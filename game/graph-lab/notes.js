/* =========================================================
   GRAPH LAB — SỔ TAY
   Mỗi màn mở một trang: định nghĩa, các bước của thuật toán,
   độ phức tạp và một ứng dụng thật.
   Ký hiệu: V = số đỉnh, E = số cạnh.
   ========================================================= */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.GraphNotes = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  return {
    /* ---------------- I. DUYỆT ĐỒ THỊ ---------------- */
    '1-1': {
      title: 'Duyệt theo chiều rộng (BFS)',
      body: 'Đồ thị G = (V, E) gồm tập đỉnh V và tập cạnh E nối các cặp đỉnh. Duyệt đồ thị là thăm mọi đỉnh đến được từ một đỉnh nguồn, mỗi đỉnh đúng một lần. BFS (breadth-first search) thăm theo từng lớp: nguồn, rồi các đỉnh kề nguồn, rồi các đỉnh kề lớp đó. Cấu trúc dữ liệu tạo ra kỷ luật ấy là hàng đợi — vào trước, ra trước.',
      steps: [
        'Đánh dấu nguồn s là đã thăm và đưa s vào hàng đợi.',
        'Lấy đỉnh u ở đầu hàng đợi ra.',
        'Với mỗi hàng xóm v của u chưa được đánh dấu: đánh dấu v và đưa v vào cuối hàng đợi.',
        'Lặp lại từ bước 2 cho tới khi hàng đợi rỗng.',
      ],
      cost: 'O(V + E) thời gian với danh sách kề; O(V) bộ nhớ cho hàng đợi và mảng đánh dấu.',
      use: 'Trình thu thập web (crawler) lan từ một trang ra các trang nó liên kết tới; mạng xã hội tìm "bạn của bạn" trong vòng hai bước.',
    },
    '1-2': {
      title: 'Mảng đánh dấu và chu trình',
      body: 'Trong cây, mỗi đỉnh chỉ có một lối tới. Trong đồ thị có chu trình, cùng một đỉnh có thể được nhìn thấy từ nhiều phía. Nếu không ghi nhớ đỉnh nào đã thăm, phép duyệt sẽ đưa một đỉnh vào hàng đợi nhiều lần, thậm chí chạy vòng mãi. Mấu chốt: đánh dấu ngay lúc đưa vào hàng đợi, không đợi tới lúc lấy ra.',
      steps: [
        'Giữ một mảng visited[v], ban đầu tất cả là sai.',
        'Khi xét cạnh (u, v): nếu visited[v] đã đúng thì bỏ qua cạnh này.',
        'Nếu chưa: đặt visited[v] = đúng, ghi parent[v] = u, rồi mới đưa v vào hàng đợi.',
        'Các cạnh (parent[v], v) hợp thành cây BFS — chính là các cạnh được tô đậm khi bạn chơi.',
      ],
      cost: 'Mỗi đỉnh vào hàng đợi đúng một lần, mỗi cạnh được xét không quá hai lần: vẫn là O(V + E).',
      use: 'Thuật toán "tô loang" (flood fill) trong phần mềm vẽ: mỗi điểm ảnh là một đỉnh, mảng đánh dấu ngăn việc tô lại vùng đã tô.',
    },
    '1-3': {
      title: 'BFS cho khoảng cách ngắn nhất theo số cạnh',
      body: 'Vì BFS thăm hết lớp k rồi mới sang lớp k + 1, đỉnh nào được thăm lần đầu ở lớp k thì cách nguồn đúng k cạnh — không thể có lối ngắn hơn, nếu có thì nó đã được thăm ở lớp sớm hơn. Do đó trong đồ thị không trọng số (hoặc mọi cạnh nặng như nhau), BFS chính là thuật toán tìm đường đi ngắn nhất.',
      steps: [
        'Đặt dist[s] = 0, các đỉnh khác chưa xác định.',
        'Khi lấy u ra khỏi hàng đợi và gặp hàng xóm v chưa thăm: dist[v] = dist[u] + 1, parent[v] = u.',
        'Kết thúc: dist[v] là số cạnh ít nhất từ s tới v.',
        'Muốn có chính đường đi: lần ngược parent từ v về s.',
      ],
      cost: 'O(V + E). Khi cạnh có trọng số khác nhau thì BFS không còn đúng — cần Dijkstra (chương II).',
      use: 'Tìm số bước ít nhất trong trò chơi giải đố (khối Rubik, trượt số); tính "số Erdős" hay "sáu bậc xa cách" giữa hai người.',
    },
    '1-4': {
      title: 'Duyệt theo chiều sâu (DFS)',
      body: 'DFS (depth-first search) làm ngược với BFS: từ đỉnh đang đứng, đi ngay sang một hàng xóm chưa thăm, rồi từ đó đi tiếp, sâu nhất có thể. Hết lối thì quay lui (backtrack) về đỉnh gần nhất còn lối. Cấu trúc dữ liệu đứng sau là ngăn xếp — vào sau, ra trước — hoặc chính ngăn xếp lời gọi của hàm đệ quy.',
      steps: [
        'Gọi DFS(u): đánh dấu u là đã thăm.',
        'Với mỗi hàng xóm v của u: nếu v chưa thăm thì gọi DFS(v) ngay.',
        'Khi vòng lặp ở bước 2 kết thúc, hàm trả về — đó là lúc quay lui về đỉnh đã gọi nó.',
        'Thứ tự các đỉnh được đánh dấu gọi là thứ tự thăm trước (preorder) — thứ bạn vừa bấm.',
      ],
      cost: 'O(V + E) thời gian; bộ nhớ O(V) cho ngăn xếp — trên đồ thị dài và hẹp, đệ quy có thể sâu tới V tầng.',
      use: 'Giải mê cung, sinh mê cung ngẫu nhiên, và mọi thuật toán quay lui (N quân hậu, Sudoku) đều là DFS trên cây trạng thái.',
    },
    '1-5': {
      title: 'Cây DFS, cạnh ngược và phát hiện chu trình',
      body: 'Khi chạy DFS, cạnh dẫn tới một đỉnh chưa thăm là cạnh cây. Cạnh dẫn tới một đỉnh đã thăm và còn nằm trên ngăn xếp (một tổ tiên) là cạnh ngược. Trong đồ thị vô hướng, mọi cạnh không thuộc cây DFS đều là cạnh ngược — và đồ thị có chu trình khi và chỉ khi DFS gặp ít nhất một cạnh ngược.',
      steps: [
        'Chạy DFS, ghi parent[v] cho mỗi cạnh cây (u, v).',
        'Khi xét cạnh (u, v) mà v đã thăm và v ≠ parent[u]: đó là cạnh ngược.',
        'Cạnh ngược (u, v) cùng với đường đi trên cây từ v xuống u tạo thành một chu trình.',
        'Không gặp cạnh ngược nào ⇒ đồ thị là một rừng (không chu trình).',
      ],
      cost: 'O(V + E) — phát hiện chu trình không tốn hơn một lượt duyệt.',
      use: 'Tìm khớp và cầu của mạng (các điểm mà hỏng một cái là mạng đứt đôi) dựa trên cây DFS và cạnh ngược — thuật toán Tarjan.',
    },
    '1-6': {
      title: 'Đồ thị có hướng và tính đến được',
      body: 'Trong đồ thị có hướng, cung (u, v) chỉ đi được từ u tới v. Quan hệ "đến được" không còn đối xứng: u tới được v không có nghĩa v tới được u. BFS và DFS vẫn chạy y như cũ, chỉ khác là chỉ xét các cung đi ra. Một cung trỏ về đỉnh đã thăm không mở thêm lối nào.',
      steps: [
        'Từ nguồn s, duyệt (BFS hoặc DFS) nhưng chỉ đi theo cung ra của mỗi đỉnh.',
        'Tập đỉnh được thăm chính là tập đỉnh đến được từ s.',
        'Muốn biết những đỉnh nào tới được s: đảo chiều mọi cung rồi duyệt từ s.',
        'Hai đỉnh tới được lẫn nhau thuộc cùng một thành phần liên thông mạnh.',
      ],
      cost: 'O(V + E) cho một nguồn. Tìm mọi thành phần liên thông mạnh cũng chỉ O(V + E) (Tarjan, Kosaraju).',
      use: 'Bộ dọn rác (garbage collector) kiểu mark-and-sweep: đối tượng nào không đến được từ các biến gốc thì bị thu hồi.',
    },

    /* ---------------- II. ĐƯỜNG ĐI NGẮN NHẤT ---------------- */
    '2-1': {
      title: 'Đồ thị có trọng số và bài toán đường đi ngắn nhất',
      body: 'Gán cho mỗi cạnh một trọng số w (quãng đường, thời gian, chi phí). Độ dài một đường đi là tổng trọng số các cạnh của nó. Bài toán: trong mọi đường đi từ S tới T, tìm đường có tổng nhỏ nhất. Chọn theo kiểu "cứ đi cạnh nhẹ nhất trước mắt" là tham lam cục bộ — và như bạn vừa thấy, nó sai.',
      steps: [
        'Ký hiệu d(v) là độ dài ngắn nhất từ S tới v; d(S) = 0.',
        'Tính chất con tối ưu: nếu đường ngắn nhất tới T đi qua v thì đoạn đầu của nó cũng là đường ngắn nhất tới v.',
        'Suy ra d(T) = min trên các hàng xóm u của T của d(u) + w(u, T).',
        'Mọi thuật toán đường đi ngắn nhất đều là một cách tổ chức phép tính min này.',
      ],
      cost: 'Liệt kê mọi đường đi có thể tốn thời gian hàm mũ; nhờ tính chất con tối ưu, bài toán giải được trong thời gian đa thức.',
      use: 'Ứng dụng bản đồ chỉ đường: nút giao là đỉnh, đoạn đường là cạnh, trọng số là thời gian đi ước tính.',
    },
    '2-2': {
      title: 'Phép nới lỏng (relaxation)',
      body: 'Giữ cho mỗi đỉnh một ước lượng dist[v] — độ dài đường đi tốt nhất tới v tìm được cho tới giờ, ban đầu là vô cùng. Nới lỏng cạnh (u, v) là hỏi: "đi tới u rồi qua cạnh này có tốt hơn cách đang biết để tới v không?". Nếu có thì cập nhật. Ước lượng chỉ giảm, không bao giờ thấp hơn giá trị thật.',
      steps: [
        'Khởi tạo dist[S] = 0, dist[v] = ∞ với mọi v khác.',
        'Nới lỏng (u, v): nếu dist[u] + w(u, v) < dist[v] thì đặt dist[v] = dist[u] + w(u, v) và prev[v] = u.',
        'Lặp lại phép nới lỏng theo một thứ tự nào đó cho tới khi không cạnh nào cải thiện được nữa.',
        'Khi đó dist[v] = d(v) với mọi v. Dijkstra và Bellman–Ford chỉ khác nhau ở thứ tự nới lỏng.',
      ],
      cost: 'Mỗi phép nới lỏng O(1). Tổng chi phí phụ thuộc vào số lần phải nới lỏng — chọn thứ tự khéo thì mỗi cạnh chỉ cần một lần.',
      use: 'Giao thức định tuyến RIP: mỗi router liên tục "nới lỏng" bảng khoảng cách của mình theo thông tin hàng xóm gửi sang.',
    },
    '2-3': {
      title: 'Thuật toán Dijkstra',
      body: 'Ý tưởng của Edsger Dijkstra (nghĩ ra năm 1956, công bố 1959): trong các đỉnh chưa chốt, đỉnh có dist nhỏ nhất thì không thể được cải thiện thêm — vì mọi lối vòng qua đỉnh khác đều đã dài hơn, và trọng số không âm nên đi thêm chỉ dài ra. Vậy hãy chốt nó, rồi nới lỏng các cạnh đi ra từ nó.',
      steps: [
        'dist[S] = 0, các đỉnh khác ∞; chưa đỉnh nào được chốt.',
        'Chọn đỉnh u chưa chốt có dist[u] nhỏ nhất và chốt u.',
        'Nới lỏng mọi cạnh (u, v) với v chưa chốt.',
        'Lặp lại bước 2–3 cho tới khi chốt T (hoặc chốt hết). dist[T] là đáp án.',
      ],
      cost: 'O(V²) nếu tìm đỉnh nhỏ nhất bằng cách quét mảng — tối ưu cho đồ thị dày. Điều kiện bắt buộc: không có cạnh trọng số âm.',
      use: 'Giao thức định tuyến OSPF trên Internet: mỗi router chạy Dijkstra trên bản đồ mạng để dựng bảng chuyển tiếp.',
    },
    '2-4': {
      title: 'Hàng đợi ưu tiên và độ phức tạp của Dijkstra',
      body: 'Bước tốn kém nhất của Dijkstra là "tìm đỉnh chưa chốt có dist nhỏ nhất". Hàng đợi ưu tiên (đống nhị phân — binary heap) làm việc đó trong thời gian logarit. Trên đồ thị thưa như mạng đường bộ, nơi E chỉ gấp vài lần V, cải tiến này quyết định việc thuật toán có dùng được hay không.',
      steps: [
        'Đưa (0, S) vào đống.',
        'Lấy cặp (d, u) nhỏ nhất ra. Nếu d > dist[u] thì đây là bản ghi cũ — bỏ qua.',
        'Với mỗi cạnh (u, v): nếu nới lỏng thành công thì đưa (dist[v], v) vào đống.',
        'Kết thúc khi đống rỗng hoặc khi T được lấy ra.',
      ],
      cost: 'O((V + E) log V) với đống nhị phân; O(E + V log V) với đống Fibonacci. So với O(V²) của bản quét mảng: thắng khi đồ thị thưa.',
      use: 'Mọi thư viện đồ thị thực tế (NetworkX, Boost Graph, bộ định tuyến bản đồ) đều cài Dijkstra bằng đống nhị phân.',
    },
    '2-5': {
      title: 'Đường đi có hướng và trọng số âm',
      body: 'Trên đồ thị có hướng, Dijkstra chỉ nới lỏng các cung đi ra — không cần sửa gì thêm. Nhưng nếu có cung trọng số âm thì lập luận "đỉnh nhỏ nhất không thể cải thiện" sụp đổ: một lối vòng dài hơn lúc đầu có thể được cung âm kéo xuống. Khi đó dùng Bellman–Ford: nới lỏng mọi cung, lặp V − 1 lượt.',
      steps: [
        'Khởi tạo dist như thường lệ.',
        'Lặp V − 1 lượt: trong mỗi lượt, nới lỏng lần lượt mọi cung của đồ thị.',
        'Sau lượt thứ k, dist đúng cho mọi đỉnh có đường ngắn nhất dùng không quá k cung.',
        'Chạy thêm một lượt: nếu vẫn còn cung nới lỏng được thì đồ thị có chu trình âm — không tồn tại đường ngắn nhất.',
      ],
      cost: 'Bellman–Ford: O(V · E), chậm hơn Dijkstra nhưng chấp nhận trọng số âm và phát hiện được chu trình âm.',
      use: 'Phát hiện cơ hội chênh lệch tỷ giá: lấy −log(tỷ giá) làm trọng số, một chu trình âm chính là một vòng đổi tiền có lãi.',
    },
    '2-6': {
      title: 'Cây đường đi ngắn nhất và tìm kiếm có định hướng',
      body: 'Các cạnh (prev[v], v) mà Dijkstra ghi lại hợp thành một cây gốc S: đường đi trên cây từ S tới bất kỳ đỉnh nào cũng là đường ngắn nhất tới đỉnh đó. Một lần chạy cho đáp án tới mọi đích. Khi chỉ cần một đích T, thuật toán A* thêm vào một ước lượng h(v) về quãng đường còn lại để ưu tiên các đỉnh "hướng về T".',
      steps: [
        'Chạy Dijkstra từ S, lưu prev[v] mỗi khi nới lỏng thành công.',
        'Truy vết: bắt đầu từ T, đi ngược prev cho tới S, rồi đảo dãy lại.',
        'A*: thay khoá ưu tiên dist[v] bằng dist[v] + h(v).',
        'Nếu h không bao giờ ước lượng quá quãng đường thật (ví dụ khoảng cách chim bay), A* vẫn cho đáp án tối ưu.',
      ],
      cost: 'Truy vết O(V). A* có cùng cận xấu nhất với Dijkstra nhưng thường thăm ít đỉnh hơn nhiều.',
      use: 'Tìm đường cho nhân vật trong game và cho robot: lưới ô là đồ thị, h là khoảng cách thẳng tới đích.',
    },

    /* ---------------- III. CÂY KHUNG NHỎ NHẤT ---------------- */
    '3-1': {
      title: 'Cây khung',
      body: 'Cây là đồ thị liên thông không có chu trình. Cây khung (spanning tree) của đồ thị liên thông G là một tập cạnh của G tạo thành cây và chạm tới mọi đỉnh. Cây trên V đỉnh luôn có đúng V − 1 cạnh: bớt một cạnh thì đứt, thêm một cạnh thì sinh chu trình. Cây khung nhỏ nhất (MST) là cây khung có tổng trọng số nhỏ nhất.',
      steps: [
        'Ba điều sau tương đương với "T là cây trên V đỉnh":',
        'T liên thông và có V − 1 cạnh.',
        'T không có chu trình và có V − 1 cạnh.',
        'Giữa hai đỉnh bất kỳ của T có đúng một đường đi.',
      ],
      cost: 'Đồ thị đầy đủ V đỉnh có V^(V−2) cây khung (công thức Cayley) — không thể thử hết; cần một thuật toán tham lam đúng.',
      use: 'Giao thức Spanning Tree (STP) trên switch Ethernet: tắt bớt cổng để mạng thành cây, tránh gói tin chạy vòng vô tận.',
    },
    '3-2': {
      title: 'Thuật toán Kruskal',
      body: 'Joseph Kruskal (1956): xét các cạnh theo thứ tự trọng số tăng dần, nhận cạnh nào không tạo chu trình với các cạnh đã nhận. Khác với bài toán đường đi, ở đây tham lam lại đúng — và chứng minh được nhờ tính chất lát cắt (trang 3-5).',
      steps: [
        'Sắp xếp mọi cạnh theo trọng số tăng dần.',
        'Bắt đầu với V đỉnh rời nhau, chưa có cạnh nào.',
        'Duyệt các cạnh theo thứ tự: nếu hai đầu cạnh đang ở hai mảnh khác nhau thì nhận cạnh và gộp hai mảnh; nếu cùng mảnh thì bỏ qua.',
        'Dừng khi đã nhận V − 1 cạnh.',
      ],
      cost: 'O(E log E) cho bước sắp xếp — đây là phần chi phối. Vì E ≤ V² nên cũng viết được là O(E log V).',
      use: 'Phân cụm dữ liệu (single-linkage clustering): chạy Kruskal và dừng sớm khi còn k mảnh — mỗi mảnh là một cụm.',
    },
    '3-3': {
      title: 'Tính chất chu trình và cấu trúc Union–Find',
      body: 'Tính chất chu trình: trong một chu trình bất kỳ, cạnh nặng nhất (nếu duy nhất) không thuộc cây khung nhỏ nhất nào — vì bỏ nó đi và dùng phần còn lại của chu trình thì vẫn nối được mà rẻ hơn. Để Kruskal hỏi nhanh "hai đỉnh đã cùng mảnh chưa?", ta dùng Union–Find (các tập rời nhau).',
      steps: [
        'Mỗi đỉnh giữ một con trỏ parent; đỉnh gốc của mỗi mảnh trỏ vào chính nó.',
        'find(x): lần theo parent tới gốc; trên đường về, cho mọi đỉnh trỏ thẳng vào gốc (nén đường đi).',
        'union(a, b): tìm hai gốc, gắn gốc của cây thấp hơn vào gốc cây cao hơn (gộp theo hạng).',
        'Cạnh (u, v) tạo chu trình khi và chỉ khi find(u) = find(v).',
      ],
      cost: 'Mỗi thao tác tốn O(α(V)) khấu hao — α là hàm Ackermann ngược, không vượt quá 4 với mọi kích thước thực tế.',
      use: 'Ngoài Kruskal: gộp vùng ảnh cùng màu, kiểm tra hai máy có cùng mạng không, mô phỏng thấm (percolation) trong vật lý.',
    },
    '3-4': {
      title: 'Thuật toán Prim',
      body: 'Vojtěch Jarník (1930) và Robert Prim (1957): thay vì gộp nhiều mảnh như Kruskal, chỉ nuôi một cây duy nhất. Bắt đầu từ một đỉnh bất kỳ; mỗi bước nhận cạnh nhẹ nhất nối một đỉnh trong cây với một đỉnh ngoài cây. Cấu trúc rất giống Dijkstra, chỉ khác khoá ưu tiên: trọng số của cạnh, không phải khoảng cách từ nguồn.',
      steps: [
        'Chọn một đỉnh bất kỳ làm cây ban đầu.',
        'Trong các cạnh có đúng một đầu nằm trong cây, chọn cạnh nhẹ nhất.',
        'Thêm cạnh đó và đỉnh ở đầu bên kia vào cây.',
        'Lặp lại cho tới khi cây chứa mọi đỉnh.',
      ],
      cost: 'O(E log V) với đống nhị phân; O(V²) với mảng — tốt hơn Kruskal khi đồ thị dày.',
      use: 'Thiết kế lưới điện, đường ống, mạng cáp: năm 1926 Otakar Borůvka giải bài toán này lần đầu để điện khí hoá vùng Moravia.',
    },
    '3-5': {
      title: 'Tính chất lát cắt',
      body: 'Một lát cắt chia tập đỉnh thành hai phần không rỗng. Tính chất lát cắt: với mọi lát cắt, cạnh nhẹ nhất bắc qua nó (nếu duy nhất) thuộc mọi cây khung nhỏ nhất. Đây là lý do cả Kruskal lẫn Prim đều đúng: mỗi cạnh chúng nhận đều là cạnh nhẹ nhất bắc qua một lát cắt nào đó.',
      steps: [
        'Giả sử cây khung T không chứa cạnh e — cạnh nhẹ nhất bắc qua lát cắt (S, V∖S).',
        'Thêm e vào T sinh ra đúng một chu trình; chu trình này phải bắc qua lát cắt ở một cạnh f khác.',
        'Vì e nhẹ nhất nên w(e) < w(f). Bỏ f, giữ e: vẫn là cây khung, mà nhẹ hơn.',
        'Vậy T không thể là nhỏ nhất — mâu thuẫn. (Lập luận "tráo đổi" này là mẫu chứng minh chung cho thuật toán tham lam.)',
      ],
      cost: 'Kiểm tra một cạnh (u, v) có thuộc cây khung nhỏ nhất không: O(V + E) — duyệt từ u chỉ qua các cạnh nhẹ hơn nó, nếu không tới được v thì có. Hệ quả: khi mọi trọng số đôi một khác nhau, cây khung nhỏ nhất là duy nhất.',
      use: 'Thuật toán Borůvka dùng thẳng tính chất này: mỗi mảnh đồng thời nhận cạnh nhẹ nhất đi ra khỏi nó — rất dễ chạy song song.',
    },
    '3-6': {
      title: 'Cây khung nhỏ nhất không phải cây đường đi ngắn nhất',
      body: 'Hai bài toán trông giống nhau nhưng tối ưu hai thứ khác nhau. Cây khung nhỏ nhất làm tổng trọng số của cả cây nhỏ nhất — rẻ nhất để xây. Cây đường đi ngắn nhất làm khoảng cách từ một gốc tới từng đỉnh nhỏ nhất — nhanh nhất để đi. Đường đi giữa hai đỉnh trên cây khung nhỏ nhất có thể dài hơn hẳn đường đi ngắn nhất trong đồ thị gốc.',
      steps: [
        'Ví dụ: tam giác A, B, C với AB = 2, BC = 2, AC = 3.',
        'Cây khung nhỏ nhất là {AB, BC}, tổng 4. Trên cây, A tới C dài 4.',
        'Cây đường đi ngắn nhất gốc A là {AB, AC}, tổng 5. Trên cây, A tới C dài 3.',
        'Chọn cây nào tuỳ vào thứ phải trả tiền: chi phí xây dựng hay thời gian di chuyển.',
      ],
      cost: 'Cả hai đều giải được trong O(E log V). Thêm ràng buộc (ví dụ giới hạn bậc của đỉnh) thì bài toán cây khung trở thành NP-khó.',
      use: 'Cây khung nhỏ nhất là bước đầu của thuật toán xấp xỉ cho bài toán người bán hàng (TSP) với khoảng cách thoả bất đẳng thức tam giác: đi vòng quanh cây cho lời giải không quá 2 lần tối ưu.',
    },

    /* ---------------- IV. TÔ MÀU ---------------- */
    '4-1': {
      title: 'Tô màu đỉnh và đồ thị hai phía',
      body: 'Một phép tô màu đúng gán cho mỗi đỉnh một màu sao cho hai đầu của mọi cạnh khác màu nhau. Đồ thị tô được bằng 2 màu gọi là đồ thị hai phía (bipartite): đỉnh chia thành hai nhóm, cạnh chỉ nối nhóm này với nhóm kia. Định lý König: đồ thị là hai phía khi và chỉ khi nó không chứa chu trình độ dài lẻ.',
      steps: [
        'Chọn một đỉnh chưa tô, tô màu 1 và đưa vào hàng đợi.',
        'Lấy u ra; mọi hàng xóm chưa tô của u nhận màu ngược với u và vào hàng đợi.',
        'Nếu gặp một hàng xóm đã tô cùng màu với u: có chu trình lẻ — không phải đồ thị hai phía.',
        'Lặp lại cho mọi thành phần liên thông.',
      ],
      cost: 'O(V + E) — kiểm tra 2 màu chỉ là một lượt BFS. Đây là trường hợp tô màu duy nhất dễ như vậy.',
      use: 'Bài toán ghép cặp: ứng viên – vị trí, tài xế – chuyến xe đều là đồ thị hai phía; thuật toán ghép cặp cực đại dựa vào cấu trúc này.',
    },
    '4-2': {
      title: 'Sắc số và cận dưới từ clique',
      body: 'Sắc số χ(G) là số màu ít nhất đủ để tô đúng G. Clique là một tập đỉnh đôi một kề nhau; ω(G) là kích thước clique lớn nhất. Các đỉnh của một clique buộc phải khác màu nhau hết, nên χ(G) ≥ ω(G). Tam giác là clique cỡ 3 — thấy tam giác là biết ngay cần ít nhất ba màu.',
      steps: [
        'Tìm cận dưới: chỉ ra một clique cỡ k ⇒ χ ≥ k.',
        'Tìm cận trên: chỉ ra một phép tô đúng bằng k màu ⇒ χ ≤ k.',
        'Khi hai cận gặp nhau thì χ = k.',
        'Ở màn này: tam giác cho χ ≥ 3, phép tô của bạn cho χ ≤ 3.',
      ],
      cost: 'Tìm clique lớn nhất là bài toán NP-khó; nhưng kiểm tra một clique hay một phép tô cho trước thì chỉ O(E).',
      use: 'Xếp lịch thi: mỗi môn là một đỉnh, hai môn có chung sinh viên thì nối cạnh; số màu ít nhất là số ca thi ít nhất.',
    },
    '4-3': {
      title: 'Chu trình lẻ: cần ba màu dù không có tam giác',
      body: 'Chu trình độ dài lẻ không tô được bằng hai màu: đi quanh vòng và xen kẽ hai màu, đỉnh cuối cùng sẽ kề hai đỉnh mang hai màu khác nhau. Vậy χ có thể lớn hơn ω. Khoảng cách ấy lớn tuỳ ý: phép dựng Mycielski tạo ra đồ thị không có tam giác với sắc số cao bao nhiêu cũng được — đồ thị Grötzsch (11 đỉnh) không có tam giác mà cần 4 màu.',
      steps: [
        'Chu trình chẵn C₂ₖ: χ = 2 (xen kẽ hai màu khớp ở đỉnh cuối).',
        'Chu trình lẻ C₂ₖ₊₁: χ = 3 (xen kẽ hai màu, đỉnh cuối nhận màu thứ ba).',
        'Vòng năm đỉnh ở màn này có ω = 2 nhưng χ = 3.',
        'Bài học: clique chỉ cho cận dưới; không có clique lớn chưa chắc tô được bằng ít màu.',
      ],
      cost: 'Kiểm tra "có tô được bằng 3 màu không" đã là NP-đầy đủ, kể cả khi chỉ xét đồ thị phẳng.',
      use: 'Gán tần số cho trạm phát sóng: các trạm gần nhau gây nhiễu phải dùng tần số khác; cấu trúc vòng lẻ là thứ làm tăng số tần số cần.',
    },
    '4-4': {
      title: 'Tô màu tham lam và các cận trên',
      body: 'Thuật toán tham lam: xét các đỉnh theo một thứ tự, cho mỗi đỉnh màu nhỏ nhất chưa xuất hiện ở hàng xóm của nó. Một đỉnh bậc d có nhiều nhất d hàng xóm nên luôn còn một trong d + 1 màu: χ(G) ≤ Δ + 1 với Δ là bậc lớn nhất. Định lý Brooks siết chặt hơn: χ(G) ≤ Δ, trừ khi G là đồ thị đầy đủ hoặc chu trình lẻ. Bánh xe năm nan có Δ = 5 nhưng chỉ cần 4 màu.',
      steps: [
        'Chọn một thứ tự các đỉnh v₁, v₂, …, vₙ.',
        'Với từng vᵢ: nhìn màu của các hàng xóm đã tô.',
        'Gán cho vᵢ số màu nhỏ nhất không nằm trong tập đó.',
        'Kết quả phụ thuộc thứ tự: luôn tồn tại một thứ tự cho đúng χ màu, nhưng thứ tự xấu có thể tốn nhiều hơn hẳn.',
      ],
      cost: 'O(V + E) cho một lượt tham lam. Tìm thứ tự tốt nhất thì khó ngang với chính bài toán tô màu.',
      use: 'Trình biên dịch cấp phát thanh ghi: biến là đỉnh, hai biến cùng "sống" một lúc thì nối cạnh, mỗi màu là một thanh ghi của CPU.',
    },
    '4-5': {
      title: 'Thứ tự tô và heuristic DSATUR',
      body: 'Tô ẩu dễ đi vào ngõ cụt: một đỉnh bị vây bởi đủ k màu. Heuristic DSATUR (Brélaz, 1979) chọn đỉnh khó nhất trước: đỉnh có bậc bão hoà cao nhất, tức đang thấy nhiều màu khác nhau nhất ở hàng xóm. Khi cần đáp án chính xác, ta kết hợp nó với quay lui — đúng thứ nút gợi ý của trò chơi này làm.',
      steps: [
        'Tô đỉnh có bậc lớn nhất bằng màu 1.',
        'Trong các đỉnh chưa tô, chọn đỉnh có nhiều màu khác nhau nhất ở hàng xóm (hoà thì lấy đỉnh bậc lớn hơn).',
        'Gán cho nó màu nhỏ nhất còn hợp lệ.',
        'Nếu không còn màu nào trong k màu: quay lui, đổi màu đỉnh tô gần nhất rồi thử lại.',
      ],
      cost: 'DSATUR không quay lui: O(V²), tối ưu trên đồ thị hai phía. Bản có quay lui cho đáp án đúng nhưng tốn thời gian hàm mũ trong trường hợp xấu.',
      use: 'Sudoku là bài toán tô 9 màu: 81 ô là đỉnh, hai ô cùng hàng, cột hoặc khối thì kề nhau. Người chơi giỏi cũng điền ô ít lựa chọn nhất trước.',
    },
    '4-6': {
      title: 'Định lý bốn màu',
      body: 'Đồ thị phẳng là đồ thị vẽ được trên mặt phẳng mà không cạnh nào cắt nhau — như mọi bản vẽ trong trò chơi này. Định lý bốn màu: mọi đồ thị phẳng đều có χ ≤ 4. Giả thuyết do Francis Guthrie nêu năm 1852; Kenneth Appel và Wolfgang Haken chứng minh năm 1976 bằng cách dùng máy tính kiểm tra gần hai nghìn cấu hình — chứng minh lớn đầu tiên dựa vào máy tính.',
      steps: [
        'Bản đồ → đồ thị: mỗi vùng là một đỉnh, hai vùng chung một đoạn biên thì nối cạnh. Đồ thị thu được luôn phẳng.',
        'Công thức Euler cho đồ thị phẳng liên thông: V − E + F = 2, suy ra E ≤ 3V − 6.',
        'Hệ quả: luôn có một đỉnh bậc không quá 5 — từ đó chứng minh được định lý sáu màu, rồi năm màu, bằng quy nạp.',
        'Bước từ năm xuống bốn màu thì chưa có chứng minh nào kiểm tra được bằng tay.',
      ],
      cost: 'Tô đồ thị phẳng bằng 4 màu: có thuật toán O(V²). Nhưng quyết định xem nó tô được bằng 3 màu hay không vẫn là NP-đầy đủ.',
      use: 'Tô bản đồ hành chính; kiểm thử mạch in — các đường mạch có thể chạm nhau được chia thành ít nhóm nhất để kiểm tra ngắn mạch.',
    },

    /* ---------------- V. TOPO & LUỒNG CÔNG VIỆC ---------------- */
    '5-1': {
      title: 'DAG và thứ tự topo',
      body: 'DAG (directed acyclic graph) là đồ thị có hướng không có chu trình. Nó mô tả quan hệ phụ thuộc: cung u → v nghĩa là u phải xong trước v. Một thứ tự topo là cách xếp mọi đỉnh thành một hàng sao cho mọi cung đều chỉ từ trái sang phải. Thứ tự topo tồn tại khi và chỉ khi đồ thị là DAG — một chu trình nghĩa là các việc chờ nhau vòng tròn.',
      steps: [
        'Đỉnh nguồn là đỉnh không có cung vào: việc không chờ ai. Mọi DAG có ít nhất một đỉnh nguồn.',
        'Đặt một đỉnh nguồn lên đầu hàng.',
        'Xoá nó cùng các cung đi ra; phần còn lại vẫn là DAG nên lại có đỉnh nguồn.',
        'Lặp lại. Thường có nhiều thứ tự topo đúng — bất cứ khi nào có hai đỉnh nguồn cùng lúc.',
      ],
      cost: 'O(V + E). Số thứ tự topo có thể lên tới V! (khi không có cung nào), và việc đếm chúng là bài toán #P-đầy đủ.',
      use: 'Công cụ build như Make: tệp nào phụ thuộc tệp nào tạo thành DAG, và make biên dịch theo một thứ tự topo.',
    },
    '5-2': {
      title: 'Thuật toán Kahn',
      body: 'Arthur Kahn (1962) biến ý "lấy dần đỉnh nguồn" thành thuật toán hiệu quả bằng cách đếm bậc vào. Thay vì xoá đỉnh thật, chỉ cần giảm bộ đếm của các đỉnh nó trỏ tới; đỉnh nào bộ đếm về 0 thì đã sẵn sàng.',
      steps: [
        'Tính indeg[v] = số cung đi vào v, với mọi v.',
        'Đưa mọi đỉnh có indeg = 0 vào hàng đợi.',
        'Lấy u ra, ghi u vào kết quả; với mỗi cung u → v: giảm indeg[v] đi 1, nếu về 0 thì đưa v vào hàng đợi.',
        'Hết hàng đợi mà kết quả chưa đủ V đỉnh ⇒ đồ thị có chu trình, không có thứ tự topo.',
      ],
      cost: 'O(V + E): mỗi đỉnh vào hàng đợi một lần, mỗi cung được trừ một lần.',
      use: 'Trình quản lý gói (apt, npm, pip) cài các gói phụ thuộc theo thứ tự topo, và báo lỗi "phụ thuộc vòng" đúng theo bước 4.',
    },
    '5-3': {
      title: 'Đường găng (critical path)',
      body: 'Gán cho mỗi việc một thời lượng. Nếu có đủ người để chạy song song mọi việc không phụ thuộc nhau, thời gian ngắn nhất để xong cả dự án bằng độ dài của chuỗi phụ thuộc dài nhất — đường găng. Việc nằm trên đường găng mà trễ một ngày thì cả dự án trễ một ngày. Phương pháp CPM do Kelley và Walker phát triển cuối thập niên 1950.',
      steps: [
        'Độ dài một chuỗi = tổng thời lượng các việc trên chuỗi.',
        'Đường găng = chuỗi dài nhất đi từ một việc mở đầu tới một việc kết thúc.',
        'Thời gian hoàn thành tối thiểu của dự án = độ dài đường găng.',
        'Lưu ý: việc lâu nhất chưa chắc nằm trên đường găng; thứ quyết định là tổng của cả chuỗi.',
      ],
      cost: 'Tìm đường dài nhất trong đồ thị tổng quát là NP-khó. Trong DAG thì chỉ O(V + E) — nhờ có thứ tự topo.',
      use: 'Quản lý dự án xây dựng và phần mềm: sơ đồ Gantt tô đỏ đường găng để biết việc nào không được phép trễ.',
    },
    '5-4': {
      title: 'Sắp xếp topo bằng DFS',
      body: 'Cách thứ hai để có thứ tự topo: chạy DFS và ghi lại thời điểm mỗi đỉnh hoàn tất (mọi đỉnh nó trỏ tới đã được xử lý xong). Một đỉnh luôn hoàn tất sau mọi đỉnh mà nó trỏ tới, nên đảo ngược thứ tự hoàn tất sẽ cho một thứ tự topo. DFS cũng phát hiện chu trình: gặp một cung trỏ về đỉnh còn đang nằm trên ngăn xếp.',
      steps: [
        'Mỗi đỉnh có ba trạng thái: chưa thăm, đang xử lý (trên ngăn xếp), đã xong.',
        'DFS(u): đánh dấu u đang xử lý; với mỗi cung u → v: nếu v chưa thăm thì DFS(v); nếu v đang xử lý thì có chu trình.',
        'Khi xét hết các cung của u: đánh dấu u đã xong và đẩy u vào đầu danh sách kết quả.',
        'Gọi DFS từ mọi đỉnh chưa thăm. Danh sách kết quả là một thứ tự topo.',
      ],
      cost: 'O(V + E), ngang Kahn. Kahn dễ mở rộng sang chạy song song; DFS tiện khi đồ thị được sinh dần theo nhu cầu.',
      use: 'Apache Airflow và các bộ lập lịch dữ liệu từ chối nạp một DAG có chu trình ngay từ bước phân tích, bằng đúng phép kiểm tra này.',
    },
    '5-5': {
      title: 'Quy hoạch động trên DAG: thời điểm sớm nhất và độ trễ cho phép',
      body: 'Thứ tự topo cho phép tính mọi đại lượng "phụ thuộc vào tiền đề" chỉ trong một lượt. Thời điểm kết thúc sớm nhất EF(v) của một việc bằng thời lượng của nó cộng với EF lớn nhất trong các tiền đề. Tính ngược từ cuối lên ta được thời điểm kết thúc muộn nhất LF(v) mà không làm trễ dự án. Hiệu LF − EF là độ trễ cho phép (slack); việc có slack bằng 0 nằm trên đường găng.',
      steps: [
        'Duyệt các việc theo thứ tự topo.',
        'EF(v) = d(v) + max EF(u) trên mọi tiền đề u của v (không có tiền đề thì max = 0).',
        'Thời gian dự án = max EF(v). Lần ngược theo tiền đề đạt max để lấy ra đường găng.',
        'Duyệt ngược thứ tự topo để tính LF(v) = min (LF(w) − d(w)) trên các việc w đứng ngay sau v (việc kết thúc lấy LF = thời gian dự án); slack(v) = LF(v) − EF(v).',
      ],
      cost: 'O(V + E) cho mỗi lượt xuôi và ngược — mỗi cung chỉ được xem một lần.',
      use: 'Bảng tính điện tử: các ô tham chiếu nhau tạo thành DAG, và khi một ô đổi giá trị, các ô phụ thuộc được tính lại theo thứ tự topo.',
    },
    '5-6': {
      title: 'Lập lịch song song và giới hạn của việc tăng tốc',
      body: 'Đường găng là cận dưới cho thời gian hoàn thành, dù có bao nhiêu máy đi nữa: các việc trên một chuỗi phụ thuộc không thể chạy cùng lúc. Tổng thời lượng mọi việc là thời gian khi chỉ có một máy. Tỷ số giữa hai con số là mức tăng tốc tối đa mà việc song song hoá đem lại. Muốn nhanh hơn nữa thì phải rút ngắn chính các việc trên đường găng — hoặc cắt bớt phụ thuộc.',
      steps: [
        'T₁ = tổng thời lượng mọi việc (một máy làm tuần tự).',
        'T∞ = độ dài đường găng (vô số máy).',
        'Với p máy: thời gian tối ưu Tₚ ≥ max(T₁ / p, T∞).',
        'Lập lịch tham lam (hễ có máy rảnh và việc sẵn sàng thì chạy) luôn đạt Tₚ ≤ T₁ / p + T∞ — không quá 2 lần tối ưu.',
      ],
      cost: 'Tìm lịch tối ưu cho p máy với thời lượng bất kỳ là NP-khó; lịch tham lam ở trên chỉ tốn O(V + E) cộng chi phí hàng đợi.',
      use: 'Hệ thống CI và build phân tán (Bazel, GitHub Actions, Airflow) chạy song song các bước độc lập; đường găng của pipeline là thời gian chờ ngắn nhất có thể đạt.',
    },
  };
});
