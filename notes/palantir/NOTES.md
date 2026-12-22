# Notes

- Ngôn ngữ: viết tiếng Việt, giữ thuật ngữ Palantir bằng tiếng Anh (object type, backing datasource, action type...).
- Luôn nối khái niệm mới với RDF/OWL đã học (IRI, owl:Class, ObjectProperty, SHACL) để tận dụng nền cũ và chỉ rõ chỗ phép so sánh không còn đúng.
- Ví dụ luôn lấy từ nhà máy may: ProductionOrder, Style, BOM, SewingLine, QCInspection, Lot.
- Đề cương tổng: `../../research/palantir-foundry-concepts.md` (6 tầng). Tài liệu đó có mục "Claims chưa xác minh", không dạy các ý đó như sự thật.
- Người dùng thích học bằng làm: mỗi bài nên có một bài thực hành nhỏ chạy được bằng Python.
- Tiến độ tổng của cả dự án còn ghi ở `PROGRESS.md` ở gốc repo; cập nhật dòng "Palantir" ở đó khi có bài mới.

- Người dùng muốn **soạn sẵn toàn bộ bài** ngay từ đầu (2026-12-22), không đợi học xong bài trước. Bài 0001-0009 đã soạn; mục lục ở `index.html`. Khi người dùng báo kết quả, điều chỉnh/viết thêm bài dựa trên learning records.
- Code lời giải mỗi bài đã được chạy thử trước khi đưa vào bài; giữ quy tắc này cho bài mới.

## Đề cương (đã soạn đủ 0001-0009)
1. Data → Ontology: một dòng = một object, primary key (bài 0001)
2. Dataset có version: transaction, snapshot vs append
3. Transform + data expectations: từ raw đến clean dataset
4. Link types: foreign key, join table, object-backed link
5. Funnel: changelog → merge edits → index
6. User edits và conflict resolution, materialization
7. Action types: rules, parameters, submission criteria, writeback webhook
8. Security: markings đi theo lineage vs lọc lúc đọc
9. Agent dùng ontology qua tools (object query + action)
