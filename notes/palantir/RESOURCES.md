# Palantir Foundry Ontology Resources

## Knowledge

- [Foundry platform summary for LLMs](https://www.palantir.com/docs/foundry/getting-started/foundry-platform-summary-llm/)
  Trang tóm tắt chính thức toàn bộ Foundry trên một trang: luồng source → dataset → ontology → action → writeback, "one row = one object". Dùng cho: cái nhìn tổng thể, ôn lại bản đồ các tầng.
- [Create an object type](https://www.palantir.com/docs/foundry/object-link-types/create-object-type/)
  Quy tắc primary key (unique, deterministic), title key, một datasource chỉ back một object type. Dùng cho: thiết kế backing dataset.
- [Properties overview](https://www.palantir.com/docs/foundry/object-link-types/properties-overview/)
  Bảng base types và kiểu nào được làm primary key/title key. Dùng cho: chọn kiểu dữ liệu cho property.
- [Object types overview](https://www.palantir.com/docs/foundry/object-link-types/object-types-overview/)
  Định nghĩa object type (thực thể hoặc sự kiện), object type không có datasource. Dùng cho: quyết định cái gì là object.
- [Create a link type](https://www.palantir.com/docs/foundry/object-link-types/create-link-type/)
  Foreign key cho 1:N, join table cho M:N, object-backed link. Dùng cho: thiết kế quan hệ.
- `../../research/palantir-foundry-concepts.md` (local)
  Bản đồ 6 tầng do agent tổng hợp từ khoảng 60 trang docs, có link nguồn từng ý và danh sách ý chưa xác minh. Dùng cho: đề cương và tra nhanh; kiểm tra lại link gốc trước khi dạy.

## Wisdom (Communities)

- Chưa kiểm định. Ứng viên: Palantir Developer Community (community.palantir.com), cần mở và đánh giá trước khi đề xuất.

## Gaps

- Chưa có nguồn chính thức nào hướng dẫn dựng lại kiến trúc này bằng công cụ mã nguồn mở; phần đó là thiết kế riêng, cần ghi rõ là khuyến nghị.
- Chưa mở các trang về Funnel, user edits, action types trong phiên dạy; mở trước khi dạy các bài đó.
