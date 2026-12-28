"""Frontend nói chuyện, backend làm việc chậm. Đồng hồ ảo nên chạy tức thì và lần nào cũng ra kết quả y hệt."""
import asyncio, itertools
from dataclasses import dataclass, field

class VirtualLoop(asyncio.SelectorEventLoop):            # sleep(3) nhảy đồng hồ 3 giây thay vì chờ thật
    now = 0.0
    def time(self): return self.now
    def _run_once(self):
        if not self._ready and self._scheduled: self.now = max(self.now, self._scheduled[0]._when)
        super()._run_once()

@dataclass
class Task:
    id: str; what: str; rev: int = 1; state: str = "chạy"; result: str = ""; reported: bool = False

@dataclass
class Speech:                                            # một lượt nói gồm nhiều mẩu, biết khách đã nghe tới đâu
    chunks: list; task: Task | None = None; heard: int = 0

@dataclass
class Call:
    log: list = field(default_factory=list); tasks: dict = field(default_factory=dict); booked: dict = field(default_factory=dict)
    outbox: asyncio.PriorityQueue = field(default_factory=asyncio.PriorityQueue); seq: itertools.count = field(default_factory=itertools.count)
    playing: asyncio.Task | None = None; current: Speech | None = None; user_talking: bool = False

    def say_log(self, who, text): self.log.append(f"{asyncio.get_running_loop().time():5.1f}s {who:6} {text}")
    def enqueue(self, prio, sp): self.outbox.put_nowait((prio, next(self.seq), sp))      # số nhỏ được nói trước

    async def speaker(self):
        while True:
            while self.user_talking or self.outbox.empty(): await asyncio.sleep(0.05)      # chọn câu SAU khi khách dứt lời
            _, _, sp = self.outbox.get_nowait()
            if sp.task and (self.tasks.get(sp.task.id) is not sp.task or sp.task.state == "huỷ"): continue   # kết quả đã cũ
            self.current, self.playing = sp, asyncio.create_task(self.play(sp))
            try: await self.playing
            except asyncio.CancelledError: self.say_log("[cắt]", f"đã nghe {sp.heard}/{len(sp.chunks)} mẩu")
            else:
                if sp.task: sp.task.reported = True
            self.playing = None

    async def play(self, sp):
        while sp.heard < len(sp.chunks):
            self.say_log("bot", sp.chunks[sp.heard]); await asyncio.sleep(1.2); sp.heard += 1   # chỉ tính khi phát hết mẩu

    def barge_in(self):
        """Dừng tiếng, KHÔNG dừng việc. Phần chưa nghe quay lại hàng đợi, xếp sau câu trả lời cho khách."""
        if self.playing and not self.playing.done():
            sp = self.current; self.playing.cancel()
            if sp.task: self.enqueue(5, Speech(["Quay lại chuyện lúc nãy ạ:"] + sp.chunks[sp.heard:], sp.task))

    def start(self, tid, what, secs):
        old = self.tasks.get(tid); t = Task(tid, what, (old.rev + 1) if old else 1); self.tasks[tid] = t
        self.say_log("[việc]", f"{tid} bản {t.rev}: {what}"); asyncio.create_task(self.backend(t, secs)); return t

    async def backend(self, t, secs):
        async def nudge():                               # chỉ giữ chỗ khi thật sự lâu, và chỉ một lần
            await asyncio.sleep(2.0)
            if t.state == "chạy" and self.tasks[t.id] is t: self.enqueue(3, Speech([f"Em vẫn đang {t.what} ạ."]))
        n = asyncio.create_task(nudge()); await asyncio.sleep(secs); n.cancel()
        if self.tasks[t.id] is not t: return self.say_log("[bỏ]", f"kết quả {t.id} bản {t.rev} đã lỗi thời")
        key = (t.id, t.rev); self.booked.setdefault(key, f"mã {t.id}-{t.rev}")          # khoá chống ghi hai lần
        t.state, t.result = "xong", self.booked[key]
        self.enqueue(4, Speech([f"Xong việc {t.what},", self.booked[key] + ",", "em đã nhắn tin xác nhận."], t))

async def scenario():
    c = Call(); sp = asyncio.create_task(c.speaker())
    async def user(at, text, act, talk=0.8):
        await asyncio.sleep(at); c.user_talking = True; c.say_log("khách", text); c.barge_in(); await asyncio.sleep(talk); c.user_talking = False; act()
    await asyncio.gather(
        user(0, "Đặt bàn thứ Sáu cho 4 người", lambda: (c.start("BÀN", "đặt bàn thứ Sáu", 5), c.enqueue(1, Speech(["Dạ, em đặt ngay."])))),
        user(4, "À khoan, thứ Bảy nhé", lambda: (c.start("BÀN", "đặt bàn thứ Bảy", 5), c.enqueue(1, Speech(["Dạ, em đổi sang thứ Bảy."])))),
        user(11.4, "Quán có chỗ đậu xe không?", lambda: c.enqueue(1, Speech(["Dạ có, hầm B1 miễn phí."]))))
    await asyncio.sleep(12); sp.cancel(); print("\n".join(c.log)); print("đơn đã ghi:", list(c.booked.values()), "| đã báo khách:", c.tasks["BÀN"].reported)

loop = VirtualLoop(); asyncio.set_event_loop(loop); loop.run_until_complete(scenario())
