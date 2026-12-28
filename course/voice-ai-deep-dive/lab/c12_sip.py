"""Một cuộc gọi SIP + RTP + DTMF (RFC 4733) viết tay, hai đầu trong một process, chỉ dùng 127.0.0.1."""
import asyncio, random, struct, time
import numpy as np

T0 = time.perf_counter(); IP = "127.0.0.1"
def say(who, msg): print(f"{1000*(time.perf_counter()-T0):7.1f} ms  {who:4} {msg}")

def sdp(port):
    return (f"v=0\r\no=- 1 1 IN IP4 {IP}\r\ns=-\r\nc=IN IP4 {IP}\r\nt=0 0\r\nm=audio {port} RTP/AVP 0 101\r\n"
            "a=rtpmap:0 PCMU/8000\r\na=rtpmap:101 telephone-event/8000\r\na=fmtp:101 0-15\r\na=ptime:20\r\na=sendrecv\r\n")

def msg(first, cseq, branch, body="", to_tag=""):
    h = [first, f"Via: SIP/2.0/UDP {IP};branch={branch}", "Max-Forwards: 70", "From: <sip:khach@lab.invalid>;tag=a1",
         f"To: <sip:bot@lab.invalid>{to_tag}", "Call-ID: lab-1", f"CSeq: {cseq}", f"Content-Length: {len(body)}"]
    if body: h.append("Content-Type: application/sdp")
    return ("\r\n".join(h) + "\r\n\r\n" + body).encode()

def media_port(text): return int(next(l for l in text.splitlines() if l.startswith("m=audio")).split()[1])

def ulaw(x):                                            # G.711 mu-law, vào int16 ra byte
    s = np.where(x < 0, 0x80, 0); m = np.minimum(np.abs(x.astype(np.int32)), 32635) + 132
    e = np.floor(np.log2(m)).astype(int) - 7; return (~(s | (e << 4) | ((m >> (e + 3)) & 15)) & 0xFF).astype(np.uint8).tobytes()

class UDP(asyncio.DatagramProtocol):
    def __init__(self): self.q = asyncio.Queue()
    def datagram_received(self, d, a): self.q.put_nowait((d, a))

async def open_udp():
    tr, pr = await asyncio.get_running_loop().create_datagram_endpoint(UDP, local_addr=(IP, 0))   # 0 = hệ điều hành chọn cổng trống
    return tr, pr, tr.get_extra_info("sockname")[1]

async def bot(sip, stats):
    tr, pr, _ = sip; mtr, mpr, mport = await open_udp()
    d, addr = await pr.q.get(); branch = d.decode().split("branch=")[1].split("\r\n")[0]
    tr.sendto(msg("SIP/2.0 100 Trying", "1 INVITE", branch), addr); await asyncio.sleep(0.05)
    tr.sendto(msg("SIP/2.0 180 Ringing", "1 INVITE", branch, to_tag=";tag=b1"), addr); await asyncio.sleep(0.2)
    tr.sendto(msg("SIP/2.0 200 OK", "1 INVITE", branch, sdp(mport), ";tag=b1"), addr)
    async def media():
        events = {}
        while True:
            p, _ = await mpr.q.get(); _, mpt, seq, ts, ssrc = struct.unpack("!BBHII", p[:12]); pt = mpt & 0x7F
            if pt == 0: stats["pcmu"] += 1; stats["bytes"] = len(p)
            else:
                ev, flags, dur = struct.unpack("!BBH", p[12:16]); stats["dtmf_pkts"] += 1
                if flags & 0x80 and ts not in events:       # bit E = kết thúc; timestamp chung cho cả phím
                    events[ts] = ev; say("bot", f"DTMF phím '{'0123456789*#ABCD'[ev]}' dài {dur/8:.0f} ms")
    task = asyncio.create_task(media())
    while True:
        d, addr = await pr.q.get(); first = d.decode().splitlines()[0]; say("bot", "nhận " + first)
        if first.startswith("BYE"): tr.sendto(msg("SIP/2.0 200 OK", "2 BYE", "z9hG4bK2", to_tag=";tag=b1"), addr); break
    task.cancel(); mtr.close()

async def caller(sip, bot_addr, stats):
    tr, pr, _ = sip; mtr, _, mport = await open_udp(); t1 = 0.5       # T1 = 500 ms theo RFC 3261
    inv = msg("INVITE sip:bot@lab.invalid SIP/2.0", "1 INVITE", "z9hG4bK1", sdp(mport))
    say("gọi", "INVITE lần 1 (cố ý không gửi, coi như mất trên mạng)")
    wait = t1
    while True:
        try: d, _ = await asyncio.wait_for(pr.q.get(), wait)
        except asyncio.TimeoutError: say("gọi", f"chờ {1000*wait:.0f} ms không thấy gì, gửi lại INVITE"); tr.sendto(inv, bot_addr); wait *= 2; continue
        text = d.decode(); first = text.splitlines()[0]; say("gọi", "nhận " + first)
        if "200" in first: break
        wait = 32
    tr.sendto(msg("ACK sip:bot@lab.invalid SIP/2.0", "1 ACK", "z9hG4bK3", to_tag=";tag=b1"), bot_addr)
    dst = (IP, media_port(text)); seq, ts, ssrc = 100, 0, random.getrandbits(32)
    tone = ulaw((8000 * np.sin(2 * np.pi * 300 * np.arange(160) / 8000)).astype(np.int16))
    async def rtp(pt, payload, marker=0, stamp=None):
        nonlocal seq
        mtr.sendto(struct.pack("!BBHII", 0x80, marker << 7 | pt, seq, ts if stamp is None else stamp, ssrc) + payload, dst); seq += 1
    for _ in range(25): await rtp(0, tone); ts += 160; await asyncio.sleep(0.02)
    for digit in (5, 11):                                    # phím 5 rồi phím #
        start = ts
        for k in range(1, 6): await rtp(101, struct.pack("!BBH", digit, 10, 160 * k), k == 1, start); ts += 160; await asyncio.sleep(0.02)
        for _ in range(3): await rtp(101, struct.pack("!BBH", digit, 0x80 | 10, 800), 0, start)    # gói cuối gửi 3 lần
        ts += 560; await asyncio.sleep(0.07)
    tr.sendto(msg("BYE sip:bot@lab.invalid SIP/2.0", "2 BYE", "z9hG4bK2", to_tag=";tag=b1"), bot_addr)
    d, _ = await pr.q.get(); say("gọi", "nhận " + d.decode().splitlines()[0]); mtr.close()

async def main():
    stats = dict(pcmu=0, dtmf_pkts=0, bytes=0); a, b = await open_udp(), await open_udp()
    await asyncio.gather(bot(b, stats), caller(a, (IP, b[2]), stats)); a[0].close(); b[0].close()
    print(f"\nbot nhận {stats['pcmu']} gói PCMU, mỗi gói {stats['bytes']} byte RTP; {stats['dtmf_pkts']} gói telephone-event")
    print(f"băng thông một chiều kể cả UDP/IPv4: {(stats['bytes'] + 28) * 50 * 8 / 1000:.0f} kb/s")

asyncio.run(main())
