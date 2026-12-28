"""Hai peer WebRTC thật (aiortc) nói chuyện trong một process: đọc SDP, candidate, thống kê RTP."""
import asyncio, fractions, re, time
import numpy as np
from aiortc import RTCConfiguration, RTCPeerConnection, MediaStreamTrack
from av import AudioFrame

class Tone(MediaStreamTrack):
    kind = "audio"
    def __init__(self): super().__init__(); self.n, self.t0 = 0, time.time()
    async def recv(self):
        await asyncio.sleep(max(0, self.t0 + self.n * 0.02 - time.time()))
        t = (np.arange(960) + self.n * 960) / 48000
        f = AudioFrame.from_ndarray((8000 * np.sin(2 * np.pi * 440 * t)).astype(np.int16)[None], "s16", "mono")
        f.sample_rate, f.pts, f.time_base = 48000, self.n * 960, fractions.Fraction(1, 48000)
        self.n += 1; return f

def mask(s):                                          # không in địa chỉ, cổng, định danh ra màn hình
    s = re.sub(r"(ice-ufrag:|ssrc:|candidate:|cname:)\S+", r"\1...", s)
    return re.sub(r"(udp \d+) \S+ \d+", r"\1 <ip> <port>", s)

async def main():
    a, b = (RTCPeerConnection(RTCConfiguration(iceServers=[])) for _ in range(2))   # không STUN, không ra mạng
    got = asyncio.get_running_loop().create_future(); t = {}
    @b.on("track")
    def on_track(track): got.set_result(track)
    @a.on("connectionstatechange")
    async def st(): t[a.connectionState] = time.perf_counter()
    a.addTrack(Tone()); t["start"] = time.perf_counter()
    await a.setLocalDescription(await a.createOffer()); await b.setRemoteDescription(a.localDescription)
    await b.setLocalDescription(await b.createAnswer()); await a.setRemoteDescription(b.localDescription)
    keep = ("m=", "a=group", "a=rtcp-mux", "a=rtpmap", "a=fmtp", "a=setup", "a=ice-ufrag", "a=candidate", "a=ssrc")
    seen = set()
    for line in a.localDescription.sdp.splitlines():
        line = re.sub(r"(m=audio) \d+", r"\1 <port>", mask(line))
        if line.startswith(keep) and line not in seen: seen.add(line); print(" ", line[:110])
    track = await got
    for _ in range(100): fr = await track.recv()
    print(f"nối xong sau {1000*(t['connected']-t['start']):.0f} ms (loopback); khung nhận: {fr.samples} mẫu @ {fr.sample_rate} Hz")
    for s in (await b.getStats()).values():
        if s.type == "inbound-rtp": print("inbound-rtp: packetsReceived", s.packetsReceived, "packetsLost", s.packetsLost, "jitter", s.jitter)
    await a.close(); await b.close()

asyncio.run(main())
