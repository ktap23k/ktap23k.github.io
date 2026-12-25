/* =========================================================
   GRAPH LAB — LEVELS
   30 màn, 5 chương. Toạ độ đỉnh đặt tay để bản vẽ phẳng, không cạnh nào
   cắt nhau hay chạy sát một đỉnh lạ.
   Cú pháp gọn:
     đỉnh  'A 210 50, B 110 140'        (id x y [thời lượng])
     cạnh  'A-B, A-C 4, D>E 3@0.4'      (- vô hướng, > có hướng, số = trọng số,
                                          @t = vị trí nhãn trọng số dọc theo cạnh)
   Kiểm tra bằng: node tools/check-graph-levels.js
   ========================================================= */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.GraphLevels = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const parseNodes = str => str.split(',').map(part => {
    const [id, x, y, d] = part.trim().split(/\s+/);
    const n = { id, x: Number(x), y: Number(y) };
    if (d != null) n.d = Number(d);
    return n;
  });
  const parseEdges = str => str.split(',').map(part => {
    const m = part.trim().match(/^(\S+?)([->])(\S+?)(?:\s+(\d+))?(?:@([\d.]+))?$/);
    if (!m) throw new Error('Cạnh sai cú pháp: ' + part);
    const e = { a: m[1], b: m[3] };
    if (m[4] != null) e.w = Number(m[4]);
    if (m[5] != null) e.t = Number(m[5]);
    return e;
  });

  const CHAPTERS = [
    { id: 1, roman: 'I', title: 'Duyệt đồ thị', desc: 'Thăm mọi trạm theo kỷ luật của hàng đợi (BFS), rồi của ngăn xếp (DFS).' },
    { id: 2, roman: 'II', title: 'Đường đi ngắn nhất', desc: 'Nối S tới T sao cho tổng trọng số nhỏ nhất — cái gần trước mắt chưa chắc đã gần.' },
    { id: 3, roman: 'III', title: 'Cây khung nhỏ nhất', desc: 'Nối liền mọi đỉnh bằng ít cạnh nhất và rẻ nhất, không để sót chu trình nào.' },
    { id: 4, roman: 'IV', title: 'Tô màu đồ thị', desc: 'Hai đỉnh kề nhau phải khác màu, mà số màu thì có hạn.' },
    { id: 5, roman: 'V', title: 'Sắp xếp topo & luồng công việc', desc: 'Xếp thứ tự các việc phụ thuộc nhau, rồi tìm chuỗi việc quyết định hạn chót.' },
  ];

  // Lưới 3×3 dùng lại ở vài màn
  const GRID9 = 'A 70 60, B 210 60, C 350 60, D 70 180, E 210 180, F 350 180, G 70 300, H 210 300, I 350 300';
  const PENTA = 'A 210 50, B 362 160, C 304 330, D 116 330, E 58 160';

  const RAW = [
    /* ---------------- I. DUYỆT ĐỒ THỊ ---------------- */
    {
      id: '1-1', type: 'bfs', title: 'Lan theo từng lớp', goal: 'BFS từ đỉnh A', limit: 1,
      brief: 'Bấm các đỉnh theo một thứ tự duyệt theo chiều rộng: thăm hết hàng xóm của đỉnh đang ở đầu hàng đợi rồi mới chuyển sang đỉnh kế tiếp.',
      start: 'A',
      nodes: 'A 210 50, B 110 150, C 310 150, D 50 260, E 170 260, F 310 260',
      edges: 'A-B, A-C, B-D, B-E, C-F',
    },
    {
      id: '1-2', type: 'bfs', title: 'Lối tắt và vòng lặp', goal: 'BFS từ đỉnh A', limit: 1,
      brief: 'Đồ thị giờ có chu trình: một đỉnh có thể tới được bằng nhiều lối. Mỗi đỉnh vẫn chỉ được thăm một lần, đúng lượt của hàng đợi.',
      start: 'A',
      nodes: 'A 50 170, B 160 70, C 160 270, D 270 170, E 380 70, F 380 270, G 270 340',
      edges: 'A-B, A-C, B-D, C-D, B-E, D-F, E-F, C-G',
    },
    {
      id: '1-3', type: 'bfs', title: 'Chín trạm đo', goal: 'BFS từ đỉnh E', limit: 2,
      brief: 'Xuất phát từ trạm giữa. Để ý: thứ tự thăm đi theo từng "vòng sóng" — các đỉnh cách E một cạnh, rồi hai cạnh, rồi ba.',
      start: 'E',
      nodes: GRID9,
      edges: 'A-B, B-C, A-D, B-E, D-E, C-F, D-G, E-H, G-H, H-I, F-I',
    },
    {
      id: '1-4', type: 'dfs', title: 'Đi tới cùng', goal: 'DFS từ đỉnh A', limit: 1,
      brief: 'Duyệt theo chiều sâu: từ đỉnh đang đứng, cứ bước sang một hàng xóm chưa thăm. Chỉ khi hết lối mới quay lui về đỉnh gần nhất còn lối.',
      start: 'A',
      nodes: 'A 210 50, B 110 140, C 310 140, D 50 240, E 170 240, F 310 240, G 170 340',
      edges: 'A-B, A-C, B-D, B-E, E-G, C-F',
    },
    {
      id: '1-5', type: 'dfs', title: 'Mê cung có vòng', goal: 'DFS từ đỉnh A', limit: 1,
      brief: 'Có chu trình thì DFS có thể vòng về gần chỗ cũ. Luật không đổi: luôn đi tiếp từ đỉnh vừa thăm nếu nó còn hàng xóm chưa thăm.',
      start: 'A',
      nodes: 'A 60 60, B 210 60, C 360 60, D 60 200, E 210 200, F 360 200, G 210 330',
      edges: 'A-B, B-C, A-D, B-E, C-F, D-E, E-F, E-G, D-G, F-G',
    },
    {
      id: '1-6', type: 'dfs', title: 'Phố một chiều', goal: 'DFS từ đỉnh A, theo chiều mũi tên', limit: 2, directed: true,
      brief: 'Cạnh có hướng: chỉ được đi theo chiều mũi tên. Một cung quay về đỉnh đã thăm không mở ra lối mới — lúc đó phải quay lui.',
      start: 'A',
      nodes: 'A 50 180, B 160 80, C 160 280, D 270 180, E 380 80, F 380 280, G 270 360',
      edges: 'A>B, A>C, B>D, C>D, D>E, D>F, E>B, F>C, C>G, G>F',
    },

    /* ---------------- II. ĐƯỜNG ĐI NGẮN NHẤT ---------------- */
    {
      id: '2-1', type: 'path', title: 'Hai ngả đường', goal: 'Lộ trình ngắn nhất từ S tới T', limit: 0, optimum: 7,
      brief: 'Bấm lần lượt các đỉnh (hoặc cạnh) để nối S tới T. Con số trên cạnh là quãng đường. Cạnh đầu tiên nhẹ nhất chưa chắc dẫn tới lộ trình ngắn nhất.',
      start: 'S', target: 'T',
      nodes: 'S 50 170, A 210 60, B 210 280, T 370 170',
      edges: 'S-A 2, A-T 6, S-B 4, B-T 3',
    },
    {
      id: '2-2', type: 'path', title: 'Đường vòng mà gần', goal: 'Lộ trình ngắn nhất từ S tới T', limit: 1, optimum: 7,
      brief: 'Đi thẳng qua A trông có vẻ nhanh. Hãy cộng thử từng lộ trình trước khi bấm.',
      start: 'S', target: 'T',
      nodes: 'S 50 180, A 170 70, B 170 290, C 290 180, T 390 70',
      edges: 'S-A 4, S-B 2, B-C 2, A-C 1, A-T 7, C-T 3',
    },
    {
      id: '2-3', type: 'path', title: 'Nhiều chặng, ít dặm', goal: 'Lộ trình ngắn nhất từ S tới T', limit: 1, optimum: 12,
      brief: 'Lộ trình ngắn nhất không phải lộ trình ít cạnh nhất. Ba chặng ngắn có thể thắng một chặng dài.',
      start: 'S', target: 'T',
      nodes: 'S 50 180, A 150 70, B 150 290, C 260 180, D 370 70, T 370 290',
      edges: 'S-A 3, S-B 6, A-C 4, B-C 2, A-D 9, C-D 3, C-T 8, D-T 2, B-T 11',
    },
    {
      id: '2-4', type: 'path', title: 'Lưới ô bàn cờ', goal: 'Lộ trình ngắn nhất từ S tới T', limit: 2, optimum: 12,
      brief: 'Trên lưới, đường chéo góc trông ngắn nhất về hình học — nhưng thứ cần cộng là trọng số, không phải số ô.',
      start: 'S', target: 'T',
      nodes: 'S 70 60, B 210 60, C 350 60, D 70 180, E 210 180, F 350 180, G 70 300, H 210 300, T 350 300',
      edges: 'S-B 2, B-C 6, S-D 4, B-E 3, C-F 1, D-E 1, E-F 7, D-G 5, E-H 2, F-T 4, G-H 1, H-T 5',
    },
    {
      id: '2-5', type: 'path', title: 'Cung một chiều', goal: 'Lộ trình ngắn nhất từ S tới T, theo chiều mũi tên', limit: 2, optimum: 12, directed: true,
      brief: 'Đồ thị có hướng: mỗi cung chỉ đi được một chiều. Một cung rất nhẹ cũng vô ích nếu nó chỉ ngược chiều bạn cần.',
      start: 'S', target: 'T',
      nodes: 'S 45 190, A 140 80, B 140 300, C 230 190, D 320 80, E 320 300, T 385 190',
      edges: 'S>A 2, S>B 5, A>D 8, C>A 1, B>C 1, C>D 3, C>E 5, B>E 9, D>T 4, E>T 1',
    },
    {
      id: '2-6', type: 'path', title: 'Xuyên vùng cao nguyên', goal: 'Lộ trình ngắn nhất từ S tới T', limit: 2, optimum: 16,
      brief: 'Bảy trạm, mười hai tuyến. Hãy làm như Dijkstra: lần lượt chốt khoảng cách nhỏ nhất tới từng trạm, bắt đầu từ trạm gần S nhất.',
      start: 'S', target: 'T',
      nodes: 'S 45 190, A 130 70, B 130 310, C 215 190, D 300 70, E 300 310, T 385 190',
      edges: 'S-A 4, S-B 3, S-C 9, A-C 5, B-C 4, A-D 7, B-E 8, C-D 3, C-E 2, D-E 4@0.3, D-T 6, E-T 9',
    },

    /* ---------------- III. CÂY KHUNG NHỎ NHẤT ---------------- */
    {
      id: '3-1', type: 'mst', title: 'Bỏ một cạnh thừa', goal: 'Cây khung nhỏ nhất: 3 cạnh nối đủ 4 đỉnh', limit: 1, optimum: 9,
      brief: 'Bấm vào cạnh để chọn. Cần nối liền cả bốn đỉnh bằng đúng ba cạnh, không tạo chu trình, với tổng trọng số nhỏ nhất.',
      nodes: 'A 80 70, B 340 70, C 340 290, D 80 290',
      edges: 'A-B 3, B-C 5, C-D 2, D-A 4, A-C 6@0.35',
    },
    {
      id: '3-2', type: 'mst', title: 'Nhẹ nhất trước', goal: 'Cây khung nhỏ nhất: 4 cạnh nối đủ 5 đỉnh', limit: 1, optimum: 14,
      brief: 'Thử cách của Kruskal: xét các cạnh từ nhẹ tới nặng, nhận cạnh nào không khép kín chu trình.',
      nodes: 'A 210 40, B 80 160, C 340 160, D 80 310, E 340 310',
      edges: 'A-B 4, A-C 3, B-C 6, B-D 2, C-E 5, D-E 7, B-E 8@0.35',
    },
    {
      id: '3-3', type: 'mst', title: 'Vành đai và trục', goal: 'Cây khung nhỏ nhất: 6 cạnh nối đủ 7 đỉnh', limit: 2, optimum: 15,
      brief: 'Sáu trạm vành đai và một trạm trung tâm. Mười hai tuyến có thể xây, chỉ cần sáu. Cạnh nặng nhất của một chu trình không bao giờ cần tới.',
      nodes: 'A 50 190, B 130 60, C 290 60, D 370 190, E 290 320, F 130 320, G 210 190',
      edges: 'A-B 5, B-C 2, C-D 6, D-E 3, E-F 4, F-A 1, G-A 7, G-B 3, G-C 4, G-D 2, G-E 8, G-F 6',
    },
    {
      id: '3-4', type: 'mst', title: 'Lưới điện chín làng', goal: 'Cây khung nhỏ nhất: 8 cạnh nối đủ 9 đỉnh', limit: 2, optimum: 30,
      brief: 'Kéo điện tới cả chín làng với tổng chiều dài dây ngắn nhất. Thử cách của Prim: lớn dần từ một làng, mỗi lần nhận cạnh nhẹ nhất vươn ra ngoài.',
      nodes: GRID9,
      edges: 'A-B 4, B-C 8, D-E 2, E-F 7, G-H 6, H-I 3, A-D 5, B-E 9, C-F 2, D-G 7, E-H 4, F-I 6, B-F 5, D-H 3',
    },
    {
      id: '3-5', type: 'mst', title: 'Hai vòng thành', goal: 'Cây khung nhỏ nhất: 7 cạnh nối đủ 8 đỉnh', limit: 2, optimum: 25,
      brief: 'Vòng trong toàn cạnh nhẹ, nhưng lấy hết cả vòng là thành chu trình. Với mỗi lát cắt chia đôi đồ thị, cạnh nhẹ nhất bắc qua lát cắt luôn dùng được.',
      nodes: 'A 50 50, B 370 50, C 370 340, D 50 340, E 150 145, F 270 145, G 270 245, H 150 245',
      edges: 'A-B 9, B-C 7, C-D 8, D-A 6, E-F 2, F-G 3, G-H 2, H-E 4, A-E 5, B-F 4, C-G 6, D-H 3',
    },
    {
      id: '3-6', type: 'mst', title: 'Mạng cáp mười trạm', goal: 'Cây khung nhỏ nhất: 9 cạnh nối đủ 10 đỉnh', limit: 3, optimum: 34,
      brief: 'Hai mươi tuyến cáp khả dĩ cho mười trạm. Đi có phương pháp: sắp các cạnh theo trọng số trong đầu, và luôn kiểm tra chu trình trước khi nhận.',
      nodes: 'A 50 55, B 205 45, C 365 60, D 125 165, E 285 165, F 50 280, G 205 270, H 370 275, I 125 375, J 290 375',
      edges: 'A-B 7, B-C 9, A-D 3, B-D 6, B-E 4, C-E 5, D-E 8, A-F 10, D-F 5, D-G 2, E-G 7, E-H 3, C-H 11, F-G 9, G-H 6, F-I 4, G-I 8, G-J 5, H-J 7, I-J 2',
    },

    /* ---------------- IV. TÔ MÀU ---------------- */
    {
      id: '4-1', type: 'color', title: 'Hai màu là đủ', goal: 'Tô 6 đỉnh bằng 2 màu', limit: 1, k: 2,
      brief: 'Chọn một màu rồi bấm vào đỉnh. Hai đỉnh nối với nhau không được cùng màu. Một vòng có số đỉnh chẵn chỉ cần hai màu xen kẽ.',
      nodes: 'A 210 50, B 350 125, C 350 265, D 210 340, E 70 265, F 70 125',
      edges: 'A-B, B-C, C-D, D-E, E-F, F-A',
    },
    {
      id: '4-2', type: 'color', title: 'Tam giác đòi ba', goal: 'Tô 5 đỉnh bằng 3 màu', limit: 1, k: 3,
      brief: 'Ba đỉnh đôi một kề nhau (một tam giác) buộc phải mang ba màu khác nhau. Phần còn lại tô sao cho khỏi cần màu thứ tư.',
      nodes: 'A 210 45, B 90 160, C 330 160, D 90 310, E 330 310',
      edges: 'A-B, A-C, B-C, B-D, C-E, D-E',
    },
    {
      id: '4-3', type: 'color', title: 'Vòng lẻ không tam giác', goal: 'Tô 6 đỉnh bằng 3 màu', limit: 1, k: 3,
      brief: 'Không có tam giác nào ở đây, vậy mà hai màu vẫn không đủ: vòng năm đỉnh là một chu trình lẻ, đi xen kẽ hai màu sẽ vấp ở đỉnh cuối.',
      nodes: PENTA + ', F 210 205',
      edges: 'A-B, B-C, C-D, D-E, E-A, F-A, F-C',
    },
    {
      id: '4-4', type: 'color', title: 'Bánh xe năm nan', goal: 'Tô 6 đỉnh bằng 4 màu', limit: 1, k: 4,
      brief: 'Trục bánh xe kề mọi đỉnh trên vành nên chiếm riêng một màu. Vành là chu trình lẻ, cần thêm ba màu nữa.',
      nodes: PENTA + ', O 210 205',
      edges: 'A-B, B-C, C-D, D-E, E-A, O-A, O-B, O-C, O-D, O-E',
    },
    {
      id: '4-5', type: 'color', title: 'Chín vùng, ba màu', goal: 'Tô 9 đỉnh bằng 3 màu', limit: 2, k: 3,
      brief: 'Mỗi đỉnh là một vùng trên bản đồ, mỗi cạnh là một đường biên chung. Bắt đầu từ đỉnh nhiều hàng xóm nhất — nó ít lựa chọn nhất.',
      nodes: GRID9,
      edges: 'A-B, B-C, D-E, E-F, G-H, H-I, A-D, B-E, C-F, D-G, E-H, F-I, B-D, B-F, D-H, F-H',
    },
    {
      id: '4-6', type: 'color', title: 'Bản đồ bốn màu', goal: 'Tô 9 đỉnh bằng 4 màu', limit: 2, k: 4,
      brief: 'Mọi bản đồ phẳng đều tô được bằng bốn màu — nhưng tô ẩu thì sẽ kẹt. Nhìn trước xem đỉnh nào đang bị vây bởi nhiều màu nhất.',
      nodes: 'O 210 215, P 210 105, Q 318 178, R 276 305, S 144 305, T 102 178, X 55 40, Y 365 40, Z 210 385',
      edges: 'O-P, O-Q, O-R, O-S, O-T, P-Q, Q-R, R-S, S-T, T-P, X-T, X-P, Y-P, Y-Q, X-Y, Z-R, Z-S',
    },

    /* ---------------- V. TOPO & LUỒNG CÔNG VIỆC ---------------- */
    {
      id: '5-1', type: 'topo', title: 'Dựng một trang web', goal: 'Xếp 5 việc theo thứ tự làm được', limit: 1, directed: true, shape: 'pill',
      brief: 'Mũi tên X → Y nghĩa là "X phải xong trước Y". Bấm các việc theo một thứ tự mà không việc nào chạy trước tiền đề của nó.',
      nodes: 'clone 210 45, install 210 125, lint 100 215, test 320 215, build 210 305',
      edges: 'clone>install, install>lint, install>test, lint>build, test>build',
    },
    {
      id: '5-2', type: 'topo', title: 'Dây chuyền CI/CD', goal: 'Xếp 7 bước của pipeline', limit: 1, directed: true, shape: 'pill',
      brief: 'Một pipeline phát hành điển hình. Bước nào không còn mũi tên chưa thoả chỉ vào thì chạy được — có thể có nhiều thứ tự đúng.',
      nodes: 'checkout 210 45, deps 120 125, lint 330 125, build 60 210, test 190 210, image 210 295, deploy 210 375',
      edges: 'checkout>deps, checkout>lint, deps>build, deps>test, build>image, test>image, lint>image, image>deploy',
    },
    {
      id: '5-3', type: 'crit', title: 'Việc nào giữ hạn chót', goal: 'Tìm chuỗi việc dài nhất (đường găng)', limit: 2, optimum: 14, directed: true, shape: 'pill',
      brief: 'Số bên phải mỗi việc là số ngày cần. Các nhánh chạy song song được, nên dự án dài đúng bằng chuỗi phụ thuộc nặng nhất. Bấm lần lượt các việc của chuỗi đó, từ việc mở đầu.',
      nodes: 'design 210 45 3, api 90 140 5, ui 330 140 4, test 150 240 2, docs 330 240 6, ship 210 335 1',
      edges: 'design>api, design>ui, api>test, ui>test, ui>docs, test>ship, docs>ship',
    },
    {
      id: '5-4', type: 'topo', title: 'Pipeline dữ liệu đêm', goal: 'Xếp 10 tác vụ của một DAG ETL', limit: 1, directed: true, shape: 'pill',
      brief: 'Ba nguồn dữ liệu đổ về một báo cáo. Đây chính là thứ một bộ lập lịch như Airflow phải tính trước khi chạy tác vụ đầu tiên.',
      nodes: 'orders 70 45, users 210 45, clicks 350 45, clean 70 125, dedup 350 125, join 140 210, session 300 210, agg 210 295, report 120 375, alert 300 375',
      edges: 'orders>clean, clean>join, users>join, users>session, clicks>dedup, dedup>session, join>agg, session>agg, agg>report, agg>alert',
    },
    {
      id: '5-5', type: 'crit', title: 'Huấn luyện mô hình', goal: 'Tìm chuỗi việc dài nhất (đường găng)', limit: 2, optimum: 23, directed: true, shape: 'pill',
      brief: 'Số bên phải là số giờ. Việc lâu nhất chưa chắc nằm trên đường găng — phải cộng cả chuỗi. Tính dần từ trên xuống: mỗi việc bắt đầu sớm nhất khi tiền đề chậm nhất của nó xong.',
      nodes: 'ingest 210 40 2, clean 90 120 4, label 330 120 6, feat 90 200 4, split 330 200 1, train 210 280 8, eval 110 365 2, export 315 365 3',
      edges: 'ingest>clean, ingest>label, clean>feat, label>split, clean>split, feat>train, split>train, train>eval, train>export, eval>export',
    },
    {
      id: '5-6', type: 'crit', title: 'Ngày ra mắt', goal: 'Tìm chuỗi việc dài nhất (đường găng)', limit: 3, optimum: 20, directed: true, shape: 'pill',
      brief: 'Hai việc mở đầu, mười việc tất cả, số bên phải là số ngày. Rút ngắn một việc ngoài đường găng không làm dự án xong sớm hơn — nên trước hết phải biết đường găng ở đâu.',
      nodes: 'spec 90 40 3, survey 330 40 5, backend 65 130 7, web 210 130 4, brand 355 130 2, itest 65 220 3, e2e 210 220 5, landing 355 220 4, beta 130 310 4, launch 250 390 1',
      edges: 'spec>backend, spec>web, survey>web, survey>brand, backend>itest, backend>e2e, web>e2e, web>landing, brand>landing, itest>beta, e2e>beta, beta>launch, landing>launch',
    },
  ];

  const LEVELS = RAW.map((raw, index) => Object.assign({}, raw, {
    index,
    chapter: Number(raw.id.split('-')[0]),
    directed: !!raw.directed,
    nodes: parseNodes(raw.nodes),
    edges: parseEdges(raw.edges),
  }));

  return { CHAPTERS, LEVELS };
});
