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
- [Data Connection core concepts](https://www.palantir.com/docs/foundry/data-connection/core-concepts/) · [Set up a sync](https://www.palantir.com/docs/foundry/data-connection/set-up-sync/)
  Source, file/table batch sync, CDC sync, snapshot vs append, incremental. Dùng cho: bài 0002.
- [Datasets](https://www.palantir.com/docs/foundry/data-integration/datasets/) · [Branching](https://www.palantir.com/docs/foundry/data-integration/branching/) · [Change data capture](https://www.palantir.com/docs/foundry/data-integration/change-data-capture/)
  Transaction (SNAPSHOT/APPEND/UPDATE/DELETE), dataset view, branch không merge, changelog metadata, Ontology bỏ qua ordering. Dùng cho: bài 0002, 0005.
- [Builds](https://www.palantir.com/docs/foundry/data-integration/builds/) · [Incremental transforms](https://www.palantir.com/docs/foundry/transforms-python/incremental-overview/) · [Data expectations reference](https://palantir.com/docs/foundry/transforms-python/data-expectations-reference/) · [Data Lineage](https://www.palantir.com/docs/foundry/data-lineage/overview/)
  Build/JobSpec, incremental, expectations huỷ build, lineage. Dùng cho: bài 0003.
- [Link types overview](https://www.palantir.com/docs/foundry/object-link-types/link-types-overview/) · [MDOs](https://www.palantir.com/docs/foundry/object-permissioning/multi-datasource-objects/) · [Interfaces](https://www.palantir.com/docs/foundry/interfaces/interface-overview/)
  Link hai chiều, column-wise MDO, interface. Dùng cho: bài 0004.
- [Ontology architecture](https://www.palantir.com/docs/foundry/object-backend/overview/) · [Funnel batch](https://www.palantir.com/docs/foundry/object-indexing/funnel-batch-pipelines/) · [Funnel streaming](https://www.palantir.com/docs/foundry/object-indexing/funnel-streaming-pipelines/)
  Thành phần backend, 4 bước Funnel, ngưỡng 80%, streaming không nhận edit, OSv1 hết hạn 30/06/2026. Dùng cho: bài 0005.
- [How user edits are applied](https://www.palantir.com/docs/foundry/object-edits/how-edits-applied/) · [Materializations](https://www.palantir.com/docs/foundry/object-edits/materializations/)
  Edits đi đâu, hai chiến lược xung đột, edit-only property, materialization. Dùng cho: bài 0006.
- [Action types](https://www.palantir.com/docs/foundry/action-types/overview/) · [Rules](https://www.palantir.com/docs/foundry/action-types/rules/) · [Submission criteria](https://www.palantir.com/docs/foundry/action-types/submission-criteria/) · [Webhooks](https://www.palantir.com/docs/foundry/action-types/webhooks/) · [Functions](https://www.palantir.com/docs/foundry/functions/overview/)
  Dùng cho: bài 0007.
- [Markings](https://www.palantir.com/docs/foundry/security/markings/) · [Restricted views](https://www.palantir.com/docs/foundry/security/restricted-views/) · [Object security policies](https://www.palantir.com/docs/foundry/object-permissioning/object-security-policies/) · [Projects and roles](https://www.palantir.com/docs/foundry/security/projects-and-roles/)
  Dùng cho: bài 0008.
- [Chatbot Studio](https://www.palantir.com/docs/foundry/agent-studio/overview/) · [Tools](https://www.palantir.com/docs/foundry/agent-studio/tools/) · [AIP Logic](https://www.palantir.com/docs/foundry/logic/overview/) · [AIP Evals](https://www.palantir.com/docs/foundry/aip-evals/overview/) · [OSDK](https://www.palantir.com/docs/foundry/ontology-sdk/overview/) · [Automate](https://www.palantir.com/docs/foundry/automate/overview/)
  Dùng cho: bài 0009.
- `../../research/palantir-foundry-concepts.md` (local)
  Bản đồ 6 tầng do agent tổng hợp từ khoảng 60 trang docs, có link nguồn từng ý và danh sách ý chưa xác minh. Dùng cho: đề cương và tra nhanh; kiểm tra lại link gốc trước khi dạy.

## Wisdom (Communities)

- Chưa kiểm định. Ứng viên: Palantir Developer Community (community.palantir.com), cần mở và đánh giá trước khi đề xuất.

## Gaps

- Chưa có nguồn chính thức nào hướng dẫn dựng lại kiến trúc này bằng công cụ mã nguồn mở; phần đó là thiết kế riêng, cần ghi rõ là khuyến nghị.
- Chưa xác minh được: điều kiện incremental transform quay về chế độ đầy đủ, tên chính xác các chế độ on_error của expectations ngoài FAIL, và việc primary key không được thuộc property policy (chỉ thấy trong bản tóm tắt). Không dạy các ý này.
