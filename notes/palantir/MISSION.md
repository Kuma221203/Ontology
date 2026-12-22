# Mission: Ontology vận hành kiểu Palantir cho nhà máy may

## Why
Tự dựng một hệ thống theo kiến trúc Palantir Foundry cho nhà máy may bằng công cụ mã nguồn mở. Dữ liệu ERP/MES/Excel đi qua data layer có kiểm soát vào một ontology vận hành, nơi người dùng và AI agent đọc dữ liệu, ra quyết định và ghi ngược lại bằng action.

## Success looks like
- Dựng được data layer: ingest dữ liệu mẫu (ERP đơn hàng/BOM, sản lượng chuyền, Excel QC), lưu có version, transform thành dataset sạch có kiểm tra chất lượng (primary key, schema).
- Map dataset sạch thành object type và link type, với primary key deterministic và cập nhật được khi nguồn thay đổi.
- Có action type (ví dụ chuyển chuyền, giữ lô chờ QC) có validation, có log, và xử lý đúng xung đột giữa user edit và dữ liệu nguồn.
- Một LLM agent chỉ thao tác qua object query và action, không truy cập dữ liệu thô.
- Giải thích được mỗi phần mình dựng tương ứng với khái niệm nào của Foundry và khác ở đâu.

## Constraints
- Không có tài khoản Foundry/AIP: mọi thực hành mô phỏng bằng Python, DuckDB/Postgres và graph store.
- Chưa có dữ liệu thật: dùng dữ liệu mẫu giả lập sát thực tế nhà máy may.
- Đã có nền RDF/OWL, rdflib/SPARQL, triple store, GraphRAG, SHACL (Tuần 1-6).

## Out of scope
- Học thao tác giao diện Foundry (Workshop, Pipeline Builder UI) chi tiết.
- Hạ tầng quy mô lớn (Spark cluster, streaming production).
