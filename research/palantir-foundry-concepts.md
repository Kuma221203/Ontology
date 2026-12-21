# Research: Các khái niệm Palantir Foundry để xây một business ontology đầy đủ (trọng tâm: data layer → Ontology)

Mục đích: lập bản đồ đầy đủ các khái niệm mà Palantir Foundry định nghĩa,
qua mọi tầng, để xây một *operational* ontology từ đầu tới cuối. Trọng tâm
là **data layer**: dữ liệu thô từ ERP/MES/Excel/IoT được ingest, làm sạch và
map vào Ontology như thế nào, và user edit / action ghi ngược lại ra sao.
Tài liệu này dùng làm reference để học, đặt cạnh ontology RDF/OWL của
xưởng may đang xây.

Phương pháp: đọc trực tiếp các trang primary source (palantir.com/docs/foundry,
trang "Foundry platform summary for LLMs", repo github.com/palantir). Mỗi
claim có link tới đúng trang doc. Nhiều trang doc của Palantir có phần
navigation rất dài nên một số trang chỉ đọc được một phần thân bài; chỗ nào
không xác minh được thì ghi rõ **\[chưa xác minh\]**. Ngày đọc: 2026-12-21.
Nguồn secondary (community forum, search snippet) được gắn nhãn
**(secondary)**.

---

## TL;DR

- Palantir tự mô tả Foundry gồm **hai tầng lõi**: *data layer* (datasets,
files, transforms, dùng để "store, clean, and version data") và *object
layer* (Ontology: objects, properties, links, dùng để "model real-world
entities and decisions"). Luồng chuẩn là: Source systems → Connectors →
Datasets → Transforms → Clean datasets → Ontology → Applications →
Decisions → Actions → Writeback ra hệ thống ngoài
([Foundry platform summary for LLMs](https://www.palantir.com/docs/foundry/getting-started/foundry-platform-summary-llm/)).
Trang đó còn viết thẳng: "The Ontology is not a semantic layer."
- **Cầu nối data → Ontology** là: mỗi object type được *backed* bởi một (hoặc
nhiều) datasource (dataset, restricted view, stream, virtual table); "one
row = one object"; primary key phải unique và deterministic; một service
tên **Object Data Funnel** tính diff (changelog) của datasource, *merge*
với user edits theo primary key, rồi index vào **Object Storage v2**
([Funnel batch pipelines](https://www.palantir.com/docs/foundry/object-indexing/funnel-batch-pipelines/)).
- **User edits không ghi vào dataset nguồn.** Edits được áp lên index ngay
lập tức, rồi Funnel định kỳ (khi có transaction mới hoặc mỗi 6 giờ) lưu
chúng vào dataset do Funnel quản lý. Mặc định "Apply user edits": property
đã bị user sửa sẽ *luôn* giữ giá trị user, kể cả khi nguồn đổi sau đó
([How user edits are applied](https://www.palantir.com/docs/foundry/object-edits/how-edits-applied/)).
Muốn đưa trạng thái "nguồn + edits" xuống pipeline thì dùng
**materialization**
([Materializations](https://www.palantir.com/docs/foundry/object-edits/materializations/)).
- **OSv1 (Phonograph) là legacy**: doc ghi "will be unavailable after June
30, 2026". OSv2 là canonical store. Nhiều tính năng (MDO, conflict
resolution "most recent value", Ontology SQL, streaming object types) chỉ
có trên OSv2
([Ontology architecture](https://www.palantir.com/docs/foundry/object-backend/overview/)).
- **Dataset = Git cho dữ liệu**: transaction (SNAPSHOT/APPEND/UPDATE/DELETE)
giống commit; branch giống Git nhưng *không merge được* ở tầng dataset
([Datasets](https://www.palantir.com/docs/foundry/data-integration/datasets/),
[Branching](https://www.palantir.com/docs/foundry/data-integration/branching/)).
Việc merge thay đổi xuyên ứng dụng (pipeline + ontology + app) do
**Global Branching** và proposals đảm nhận
([Global Branching core concepts](https://www.palantir.com/docs/foundry/global-branching/core-concepts)).
- **Action type** là thứ OWL không có: một "transaction" thay đổi objects/
properties/links theo rules, có parameters, submission criteria, side
effects (notification, webhook), và có thể writeback ra ERP qua webhook
chạy *trước* khi edit được áp
([Action types overview](https://www.palantir.com/docs/foundry/action-types/overview/),
[Webhooks](https://www.palantir.com/docs/foundry/action-types/webhooks/)).
- **Security đi theo dữ liệu**: Projects + roles (discretionary), Markings +
Organizations (mandatory, kế thừa theo lineage). Restricted views và
object/property security policies chỉ lọc **lúc đọc**, không theo dữ liệu
xuống export/output
([Markings](https://www.palantir.com/docs/foundry/security/markings/),
[Object and property security policies](https://www.palantir.com/docs/foundry/object-permissioning/object-security-policies/)).
- **LLM dùng Ontology qua tools**: AIP Chatbot (trước đây gọi là AIP Agent)
có các tool Action, Object query, Function...; Action có thể chạy tự động
hoặc chờ user xác nhận
([Chatbot Studio tools](https://www.palantir.com/docs/foundry/agent-studio/tools/)).

---

## Bảng tổng quan theo tầng


| Tầng                      | Khái niệm chính                                                                                                                                                                                                                                                                                   | Mục đích một dòng                                                                           |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| 1. Data integration       | Source, Connector, Agent / Foundry worker, Secure tunnel, Batch sync (file / table, incremental), Streaming sync, CDC sync, Virtual table, Listener, Export, Webhook (Data Connection)                                                                                                            | Đưa dữ liệu từ hệ thống ngoài vào (và ra khỏi) Foundry                                      |
| 2. Storage & transform    | Dataset, Transaction, Dataset view, Schema, View (union/dedup), Stream, Media set, Pipeline Builder, Code Repositories / transforms (incremental), Build, JobSpec, Schedule, Branch, Global Branching, Data Lineage, Health checks, Data expectations                                             | Lưu trữ có version, làm sạch, biến đổi, kiểm soát chất lượng                                |
| 3. Data → Ontology bridge | Backing datasource, Primary key, Title, Property mapping, MDO, OSv1/OSv2, Object Data Funnel (changelog → merge → index → hydrate), Streaming / direct datasources, User edits, Conflict resolution, Writeback dataset, Materialization                                                           | Biến hàng của dataset thành object có thể truy vấn và sửa được                              |
| 4. Ontology               | Object type, Property (base types, struct, array, time series, geo, media ref), Shared property, Value type, Link type (1:1, 1:N, M:N, object-backed), Interface, Action type (rules, parameters, submission criteria, side effects), Function, Ontology Manager, Ontology proposals, Marketplace | Mô hình nghiệp vụ: danh từ (objects), quan hệ (links), động từ (actions), logic (functions) |
| 5. Security & governance  | Space, Project, Roles, Organizations, Markings, Restricted views, Object/property security policies, Project-based ontology permissions                                                                                                                                                           | Ai được thấy / sửa gì, và kiểm soát đi theo lineage                                         |
| 6. Application & AI       | Workshop, Object Explorer, Quiver, Slate (legacy), OSDK, Ontology SQL, Automate, AIP Logic, AIP Chatbot Studio (trước là Agent Studio), AIP Evals                                                                                                                                                 | Người dùng và LLM đọc / quyết định / hành động trên Ontology                                |


---

## 1. Data integration / ingestion (Data Connection)

### 1.1 Source

- **Định nghĩa:** "A Source represents a single connection to an external
system." Mỗi source dùng một connector và chạy trên một worker
([Data Connection core concepts](https://www.palantir.com/docs/foundry/data-connection/core-concepts/)).
- **Connector:** integration dựng sẵn tới database, cloud storage, API,
enterprise system
([Platform summary for LLMs](https://www.palantir.com/docs/foundry/getting-started/foundry-platform-summary-llm/)).
- **Nối với:** một source sinh ra nhiều sync / virtual table / export /
webhook.

### 1.2 Worker, Agent, Secure tunnel (cách mạng lưới đi)

- **Foundry worker (hiện hành):** "runs connectors in isolated containers on
Foundry's managed, scalable compute infrastructure". Ba kiểu kết nối:
  - *Direct connection*: "the recommended default for accessing external
  systems that accept inbound traffic from Foundry".
  - *Secure tunnel*: cho mạng private / on-prem; tunnel initiator mở kết nối
  outbound tới Foundry.
  - *Agent proxy*: cũng cho mạng private, cần một data connection agent mở
  WebSocket tới Foundry. Doc khuyên dùng secure tunnel thay agent proxy cho
  kết nối mới vì "improved stability".
- **Agent worker (legacy):** "in the legacy phase of development"; agent
poll Foundry, task chạy *trên máy agent*, credentials giải mã cục bộ. Khuyên
migrate sang Foundry worker
([Data Connection architecture](https://www.palantir.com/docs/foundry/data-connection/architecture/)).
- **Agent (chương trình cài trong mạng nội bộ):** "a downloadable program
installed within your organizational network". Yêu cầu: Linux 64-bit
(RHEL 8+ / Ubuntu 22.04+ khuyến nghị), 4 CPU, 16 GB RAM, 500 GB ở `/opt`;
chỉ một agent mỗi host; chỉ cần egress ra Foundry
([Set up an agent](https://www.palantir.com/docs/foundry/data-connection/set-up-agent/)).
- **Gotcha:** "Agent worker connections cannot be used in code"
([core concepts](https://www.palantir.com/docs/foundry/data-connection/core-concepts/)).
Với nhà máy có ERP/MES on-prem: theo doc hiện hành, hướng ưu tiên là
Foundry worker + secure tunnel, không phải agent worker.

### 1.3 Sync (batch: file vs table, incremental)

- Doc ghi chữ "sync" trước đây là thuật ngữ chung, nay "Syncs are now
separated into the more specific capabilities"
([core concepts](https://www.palantir.com/docs/foundry/data-connection/core-concepts/)).
- **File batch sync:** "Allows syncing files without a schema directly into
a Foundry dataset." (phù hợp Excel/CSV thả vào share folder / S3).
- **Table batch sync:** "Allows syncing data with a schema into a Foundry
dataset." (bảng ERP/MES SQL).
- Batch sync là transactional: fail thì dataset output không đổi
([core concepts](https://www.palantir.com/docs/foundry/data-connection/core-concepts/)).
- **Snapshot vs append:** kiểu transaction quyết định dữ liệu mới *thay thế*
hay *cộng thêm*. **Incremental table sync** theo dõi một cột luôn tăng để
chỉ lấy hàng mới
([Set up a sync](https://www.palantir.com/docs/foundry/data-connection/set-up-sync/)).
- **Gotchas:** sync trên Foundry worker bị hủy nếu chạy quá \~48 giờ; schema
thay đổi ở nguồn bị block mặc định; không cấu hình schedule ở cả Data
Connection lẫn Data Lineage cho cùng một sync
([Set up a sync](https://www.palantir.com/docs/foundry/data-connection/set-up-sync/)).
Incremental sync theo cột tăng dần **không bắt được UPDATE/DELETE** trên
hàng cũ (suy luận từ cơ chế; doc không nói thẳng) — cần CDC nếu muốn.

### 1.4 Streaming sync và CDC sync

- **Streaming sync:** "provide the ability to stream data from systems that
provide low latency data feeds" vào một streaming dataset.
- **CDC sync:** giống streaming sync nhưng "with additional changelog
metadata automatically propagated to the streaming dataset"
([core concepts](https://www.palantir.com/docs/foundry/data-connection/core-concepts/)).
- **Changelog metadata của CDC** có 3 phần: *primary key* (nhiều entry cùng
key), *ordering* (cột số; "The largest value is understood to be the most
recent"), *deletion* (boolean). Foundry resolve bằng cách group theo key,
giữ entry ordering lớn nhất, bỏ nếu deleted
([Change data capture](https://www.palantir.com/docs/foundry/data-integration/change-data-capture/)).
- **Nối với Ontology:** Ontology index changelog vào object types backed by
stream.
- **Gotchas quan trọng:**
  - OSv2 index **theo thứ tự đến, bỏ qua cột ordering** → dữ liệu đến sai
  thứ tự có thể làm Ontology hiện giá trị cũ.
  - Retention trên nguồn: "any records that do not receive updates within the
  retention window time will disappear from the Ontology."
  - Không backfill: "All changelog syncs are handled on an exclusively 'going
  forward' basis" → cần batch sync lịch sử rồi merge.
  - Phải restart CDC job thủ công sau thay đổi. Nguồn hỗ trợ: Db2, SQL
  Server, Oracle, PostgreSQL (CDC phải bật ở DB)
  ([Change data capture](https://www.palantir.com/docs/foundry/data-integration/change-data-capture/)).

### 1.5 Virtual tables (external tables)

- "Virtual tables allow you to query tables in supported data platforms
without first storing the data in a Foundry dataset." Nguồn GA: S3,
OneLake/ADLS Gen2, BigQuery, Databricks, GCS, Snowflake. Có compute
pushdown cho BigQuery, Databricks, Snowflake.
- **Có thể back object type:** "You can configure objects backed directly by
virtual tables in Ontology Manager"; object tự reindex khi phát hiện nguồn
đổi (nếu bật update detection).
- **Gotchas:** "Virtual tables do not benefit from Foundry dataset
capabilities such as dataset versioning or branching"; hiệu năng tương tác
có thể chậm hơn; không dùng được với agent proxy / agent worker
([Virtual tables](https://www.palantir.com/docs/foundry/data-integration/virtual-tables/)).

### 1.6 Listeners (push vào Foundry)

- Endpoint để hệ thống ngoài *đẩy* dữ liệu vào; loại HTTPS, WebSocket, Email
(và Generic)
([Platform summary for LLMs](https://www.palantir.com/docs/foundry/getting-started/foundry-platform-summary-llm/);
danh mục trang trong [core concepts](https://www.palantir.com/docs/foundry/data-connection/core-concepts/)).
**\[chưa xác minh chi tiết\]**: không đọc trang listeners riêng.

### 1.7 Exports và Webhooks (đi ra)

- **Exports**: file export (copy file theo lịch), table export (insert rows
theo lịch, thay cho "export tasks" legacy), streaming export (đẩy record
liên tục). Use case: "Operational data captured from end users in the
Ontology can be written to other systems".
- **Gotchas:** export không transform; bảng đích phải tồn tại sẵn; file phải
Parquet; không hỗ trợ `Array`, `Map`, `Struct`; chỉ export branch master;
dữ liệu có marking/organization không khai báo trong cấu hình export thì
không export được
([Exports](https://www.palantir.com/docs/foundry/data-connection/export-overview/)).
- **Webhooks (Data Connection):** "Webhook requests can be flexibly defined
in Data Connection" — là request tới hệ thống ngoài; được gọi từ action
types (xem §4.7)
([core concepts](https://www.palantir.com/docs/foundry/data-connection/core-concepts/)).

---

## 2. Data storage & transformation

### 2.1 Dataset

- "A dataset is the most essential representation of data from when it lands
in Foundry" — bọc một tập file trên file system; chứa structured,
unstructured, semi-structured
([Datasets](https://www.palantir.com/docs/foundry/data-integration/datasets/)).

### 2.2 Transactions

- "A transaction is analogous to a *commit* in Git: an atomic change to the
contents of a dataset." Trạng thái OPEN / COMMITTED / ABORTED.
  - **SNAPSHOT:** "replaces the current view of the dataset with a completely
  new set of files" → nền tảng batch pipeline.
  - **APPEND:** "cannot modify existing files" → nền tảng incremental.
  - **UPDATE:** thêm và có thể ghi đè file; "Do not overwrite existing files in
  an `UPDATE` transaction unless there is no other option" (phá
  incrementality).
  - **DELETE:** chỉ bỏ tham chiếu file khỏi view, không xóa file vật lý; cần
  retention policy để xóa thật
  ([Datasets](https://www.palantir.com/docs/foundry/data-integration/datasets/)).
- **Liên quan Ontology:** Funnel tính diff theo từng transaction; nếu một
transaction đổi ≥80% số hàng thì full reindex (xem §3.5). Nghĩa là pipeline
SNAPSHOT toàn bộ mỗi lần có thể gây reindex nặng.

### 2.3 Dataset view và schema

- "A dataset view represents the effective file contents of a dataset for a
branch at a point in time"; mỗi SNAPSHOT bắt đầu một view mới.
- "A schema is metadata on a *dataset view*" → schema có thể khác nhau theo
thời gian; file thực tế có thể không khớp schema
([Datasets](https://www.palantir.com/docs/foundry/data-integration/datasets/)).

### 2.4 Views (union + dedup theo primary key)

- Không phải dataset view ở trên. **View** là resource "composed of the union
of other datasets (known as backing datasets) when it is read"; có thể
"automatically perform deduplication of data with the addition of a primary
key", với resolution column (giá trị cao nhất thắng) và deletion column
tùy chọn — tức là cùng ngữ nghĩa với CDC changelog.
- **Gotchas:** View không thể là output của transform; chỉ cho dataset có
schema; PK không null và không đổi được; khuyên dùng khi backing datasets
nhận APPEND, SNAPSHOT thường xuyên gây tốn compute
([Views](https://www.palantir.com/docs/foundry/data-integration/views/)).
Doc nói View "can be used anywhere that regular datasets can be used" nhưng
**không nói rõ về việc back object type** → \[chưa xác minh\].

### 2.5 Streams và Media sets

- Stream: "a representation of data from when it lands in Foundry through
when it is processed by a downstream system"; hot buffer cho độ trễ thấp,
chuyển sang cold storage "every few minutes" thành dataset chuẩn; mỗi row là
một transaction; \~5 MB/s mỗi partition; source streaming chỉ
`AT_LEAST_ONCE`
([Streams](https://www.palantir.com/docs/foundry/data-integration/streams/)).
- Media sets: lưu dữ liệu unstructured (ảnh, PDF...); incremental transforms
hỗ trợ media sets
([Incremental transforms](https://www.palantir.com/docs/foundry/transforms-python/incremental-overview/)).
Ảnh lỗi QC có thể vào media set và gắn vào object qua media reference
property.

### 2.6 Pipeline Builder

- "Foundry's primary application for data integration", point-and-click,
coder và non-coder cùng làm. Batch & incremental chạy trên DataFusion;
streaming "not available on all Foundry environments"; hàm strongly typed
"can flag errors immediately instead of at build time"; output có thể là
dataset, media set, virtual table, **object type / link type**; có LLM node
và output checks chặn build
([Pipeline Builder overview](https://www.palantir.com/docs/foundry/pipeline-builder/overview/)).

### 2.7 Code Repositories / transforms

- "Transforms are written in Code Repositories using Python, SQL, or Java, or
in Code Workspaces using Python or R." Python: `@transform.using` (single
node) hoặc `@transform.spark.using` (Spark)
([Platform summary for LLMs](https://www.palantir.com/docs/foundry/getting-started/foundry-platform-summary-llm/)).
- **Incremental transforms:** `@incremental` đặt trên `@transform.using`,
đọc input ở mode `added`; input và output phải khác nhau; join hai input
incremental "requires special handling" — an toàn khi một bên là reference
table đọc full (snapshot input); preview trong Code Repositories "always
runs transforms in non-incremental mode"
([Incremental transforms](https://www.palantir.com/docs/foundry/transforms-python/incremental-overview/)).
Điều kiện fallback về snapshot và yêu cầu input APPEND: **\[chưa xác minh từ
trang này\]** (nằm ở trang usage reference chưa đọc).

### 2.8 Builds, JobSpecs, Schedules

- "A Build is the mechanism used to compute new versions of datasets"; một
**job** tính một hay nhiều output (cập nhật cùng nhau); **JobSpec** mô tả
input và logic. Build phát hiện cycle, mở transaction trên output (build
locking), bỏ qua dataset còn "fresh" trừ khi force build
([Builds](https://www.palantir.com/docs/foundry/data-integration/builds/)).
- **Schedules:** "used to run builds on a recurring basis"; trigger định
nghĩa điều kiện chạy; run "Succeeded" chỉ có nghĩa build đã *bắt đầu*;
schedule ở "user mode" dễ bị ảnh hưởng khi quyền user đổi
([Schedules](https://www.palantir.com/docs/foundry/data-integration/schedules/)).
Danh sách trigger types / build targets cụ thể: \[chưa xác minh\] (ở trang
reference riêng).

### 2.9 Branching (dataset) và Global Branching

- **Dataset branch:** như Git nhưng "Unlike Git, there is no support for
merging dataset branches"; mỗi branch tối đa một transaction mở; build dùng
*fallback chain* để đọc input từ branch cha
([Branching](https://www.palantir.com/docs/foundry/data-integration/branching/)).
- **Global Branching:** "fork your existing environment and work on
components of your end-to-end workflow in a contained branch", rồi merge
qua **proposal** (check conflict + approvals; một rejection chặn cả
proposal). Với ontology: "create, modify, or delete entities on the branch
without affecting the `main` branch". Gotcha: tạo/xóa resource Foundry
trên branch "will affect `main`"; merge lỗi một phần không revert được
([Global Branching core concepts](https://www.palantir.com/docs/foundry/global-branching/core-concepts)).
Trong Platform summary, Global branches "must be based on Main"
([summary](https://www.palantir.com/docs/foundry/getting-started/foundry-platform-summary-llm/)).
Một số URL doc dùng đường dẫn `foundry-branching/` nhưng trang vẫn gọi tên
là "Global Branching"
([Branching lifecycle](https://palantir.com/docs/foundry/foundry-branching/branching-lifecycle-usage)).

### 2.10 Data Lineage

- "an interactive tool that facilitates a holistic view of how data flows
through the Foundry platform" — tìm dataset, mở rộng ancestors /
descendants, tô màu bảng out-of-date, xem schema / code sinh ra bảng
([Data Lineage overview](https://www.palantir.com/docs/foundry/data-lineage/overview/)).

### 2.11 Data quality: health checks và data expectations

- **Health checks:** job-level, build-level (thành công + thời lượng),
freshness ("validate that data is being kept up-to-date")
([Health checks](https://www.palantir.com/docs/foundry/data-integration/health-checks/)).
- **Data expectations:** check viết trong transform (thư viện
`transforms-expectations`, `on_error` WARN/FAIL) có thể *fail build*,
khác health checks chạy sau build. Theo search snippet, expectation chạy
trên toàn dataset nên APPEND trùng PK sẽ fail check — **(chỉ từ search
snippet, chưa đọc trang)**
([Define data expectations](https://palantir.com/docs/foundry/maintaining-pipelines/define-data-expectations/),
[Data expectations reference](https://palantir.com/docs/foundry/transforms-python/data-expectations-reference/)).
Platform summary xác nhận: "Expectations can block builds when violated"
([summary](https://www.palantir.com/docs/foundry/getting-started/foundry-platform-summary-llm/)).
- **Liên quan Ontology:** một PK expectation trên dataset backing là lớp
bảo vệ quan trọng vì PK trùng làm *Funnel pipeline fail* trên OSv2 (§3.2).

---

## 3. Cầu nối Data → Ontology (phần quan trọng nhất)

### 3.1 Kiến trúc backend Ontology

- **Ontology Metadata Service (OMS):** định nghĩa entities (object/link/
action types).
- **Object databases:** lưu dữ liệu object đã index.
- **Object Set Service (OSS):** "the service responsible for serving reads
from the Ontology" (search, filter, aggregate).
- **Actions service:** áp user edits, kiểm quyền, giữ log.
- **Object Data Funnel:** "orchestrating data writes into the Ontology" từ
datasources và Actions.
- **Functions on Objects:** logic chạy nhanh trong ngữ cảnh vận hành
([Ontology architecture](https://www.palantir.com/docs/foundry/object-backend/overview/)).

### 3.2 Backing datasource, primary key, title, property mapping

- Object type có thể có backing datasource, hoặc không có nếu mọi object tạo
qua actions
([Object types overview](https://www.palantir.com/docs/foundry/object-link-types/object-types-overview/)).
Object type không datasource phải nằm trong project và cần object security
policy
([Ontology permissions](https://www.palantir.com/docs/foundry/object-permissioning/ontology-permissions/)).
- **Primary key:** "Every object must have a unique value"; mỗi hàng trong
datasource phải khác nhau; nên **deterministic** (ghép từ cột, không dùng
số thứ tự hay random) vì đổi key làm mất edits và links. Trên OSv2 "a
duplicate primary key will cause Funnel batch pipeline errors leading to a
build failure"; trên OSv1 trông như thành công nhưng gây thay đổi bất ngờ.
Đổi PK của object type buộc xóa toàn bộ edits.
- **Title key:** "The property that acts as a display name".
- **API names:** object type PascalCase, property camelCase, 1–100 ký tự, có
danh sách từ khóa cấm (`ontology`, `object`, `rid`, `primaryKey`...).
- **Mapping cột → property:** map thủ công, theo tên trùng ID, hoặc "Add all
unmapped columns as new properties". "A single datasource can back only one
object type." Backing datasource không được chứa cột MapType/StructType
(trang create object type), dù struct property được tạo từ struct column
(trang base types) — hai trang có vẻ mâu thuẫn, nên kiểm tra lại khi làm
([Create an object type](https://www.palantir.com/docs/foundry/object-link-types/create-object-type/),
[Base types](https://www.palantir.com/docs/foundry/object-link-types/base-types/)).
- **Kiểu nào làm PK được:** String, Integer, Short = có; Date, Timestamp,
Boolean, Byte, Long = "Discouraged"; Float/Double/Decimal, Array, Geo,
Struct, Media, Time series = không
([Properties overview](https://www.palantir.com/docs/foundry/object-link-types/properties-overview/)).

### 3.3 Multi-datasource object types (MDO)

- Object type "backed by multiple datasources", **chỉ OSv2**. Column-wise MDO
(kiểu join: mỗi tập property từ một nguồn) được hỗ trợ; row-wise (kiểu
union) **không** — dùng restricted views thay.
- Yêu cầu: chỉ Foundry datasets hoặc restricted views; không streaming; PK
phải có trong mọi datasource; mỗi property chỉ từ một datasource; tối đa 70
datasources.
- Quyền: user không có Viewer trên một nguồn thấy property đó là null. Hỗ trợ
user edits và materializations
([MDOs](https://www.palantir.com/docs/foundry/object-permissioning/multi-datasource-objects/)).
- **Ý nghĩa:** ProductionOrder có thể lấy header từ ERP và trạng thái/sản
lượng từ MES mà không cần join trước trong pipeline — nhưng hai nguồn phải
dùng chung PK.

### 3.4 Object Storage V1 (Phonograph) vs V2

- OSv1: legacy, planned deprecation, "will be unavailable after June 30,
2026". OSv2: tách indexing và querying để scale ngang; incremental indexing
bật mặc định; hàng chục tỷ object mỗi object type; streaming datasources.
- Giới hạn OSv2: tối đa 2000 properties / object type; 10.000 object edit
mỗi Action; Search Around mặc định 100.000 object
([Ontology architecture](https://www.palantir.com/docs/foundry/object-backend/overview/)).
- Với ngày hiện tại (2026-12-21), theo mốc doc thì OSv1 đã hết khả dụng; tài
liệu này coi OSv2 là mặc định.

### 3.5 Indexing: Object Data Funnel (batch)

Pipeline 4 bước
([Funnel batch pipelines](https://www.palantir.com/docs/foundry/object-indexing/funnel-batch-pipelines/)):

1. **Changelog:** "Funnel automatically computes the data difference for all
 datasources when the datasources receive new data or transactions."
2. **Merge changes:** "any recent user edits coming from Actions are joined by
 the object type's primary key."
3. **Indexing:** chuyển sang định dạng object database (index files OSv2).
4. **Hydration:** tải index files xuống disk của search nodes.

- **Incremental vs full reindex:** mặc định incremental; full reindex khi
≥80% hàng đổi trong một transaction, khi schema đổi cần replacement
pipeline, khi user yêu cầu, và **view có deletion column luôn full
reindex**.
- **Sync latency:** live pipeline chạy mỗi khi dataset nguồn cập nhật; có thể
đặt monitoring rule "Sync Propagation Delay"; replacement pipeline chạy
nền nên dữ liệu cũ vẫn phục vụ.

### 3.6 Indexing: streaming và direct datasources

- **Streaming object types:** stream làm input, index "on the order of seconds
or minutes"; mọi stream được coi như changelog, "most recent update wins";
sự kiện sai thứ tự → dữ liệu sai; nên partition theo PK và sắp theo event
time.
- **Gotchas:** "User edits are not supported on streaming object types";
record ≤1 MB; ≤250 properties; không MDO; không monitors
([Funnel streaming pipelines](https://www.palantir.com/docs/foundry/object-indexing/funnel-streaming-pipelines/)).
Giới hạn 2 MB/s mỗi object type: chỉ thấy trong search snippet của trang
FAQ, **\[chưa xác minh\]**.
- **Direct datasources \[Beta\]:** "provide low-latency writes into the
Ontology", hỗ trợ edits trên dữ liệu stream và ordering theo timestamp;
chỉ Pipeline Builder ghi được; replay pipeline "removes all existing
objects"
([Direct datasources](https://www.palantir.com/docs/foundry/object-indexing/direct-datasources/)).

### 3.7 User edits và việc merge với upstream

- Edits áp lên index ngay sau Action, sau đó định kỳ ghi vào dataset do
Funnel quản lý. Không xóa từng edit riêng lẻ được; muốn bỏ hết dùng schema
migration "drop all edits" (OSv2).
- **Conflict resolution** (cấu hình theo datasource):
  1. *Apply user edits* (mặc định): "the final state of an object is always
   determined by the user edits applied to it." Property không bị sửa vẫn
   cập nhật từ nguồn.
  2. *Apply most recent value* (chỉ OSv2): edit chỉ thắng nếu timestamp mới
   hơn timestamp property của nguồn (phải là timestamp UTC, không phải
   date). Trang search snippet ghi đây là "limited beta"; trang đọc được
   không nói beta → trạng thái **\[chưa xác minh\]**.
- "Deletions are not considered an edit"; object bị tạo lại không kế thừa
edits cũ.
- **Kiểm tra version / isolation:** OSv2 chỉ kiểm tra object dùng để sinh
edit → ít conflict hơn nhưng "does not guarantee that objects read outside
of edit generation have not changed"
([How user edits are applied](https://www.palantir.com/docs/foundry/object-edits/how-edits-applied/)).
- **(secondary)** Người dùng community báo rằng với "Apply user edits", edit
thắng trên mọi property kể cả những property bị set null ngầm
([community thread](https://community.palantir.com/t/introducing-conflict-resolution-strategies-for-ontology-user-edits-and-datasource-updates-ga/346)).

### 3.8 Writeback dataset (OSv1) và Materialization (OSv2)

- **Writeback dataset** là khái niệm OSv1; xóa cấu hình writeback dataset ở
OSv1 là xóa luôn user edits
([How user edits are applied](https://www.palantir.com/docs/foundry/object-edits/how-edits-applied/)).
- **Materialization:** dataset "of indexed data from the Ontology that
contains the latest state of each object" — để pipeline downstream dùng
trạng thái hiện tại có edits, và để tải bulk. Trên OSv2 materialization
**tùy chọn** (edits bật bằng toggle trong Ontology Manager); có thể nhiều
materialization / object type; cột lấy theo API name.
- **Gotchas:** chỉ đảm bảo snapshot mới nhất (muốn lịch sử phải tự snapshot
bằng transform); không mang restricted view policy; không tạo/sửa trên
branch; cột `__*` là metadata nội bộ, đừng dùng
([Materializations](https://www.palantir.com/docs/foundry/object-edits/materializations/)).
- **Hệ quả thiết kế:** "vòng lặp đóng" chuẩn = Action → edits → materialization
→ transform downstream (ví dụ tính KPI) → dataset → object type khác. Đừng
ghi đè lại dataset backing của chính object type đó bằng materialization
(dễ tạo vòng; đây là suy luận, doc không nói).

### 3.9 Restricted views làm backing datasource

- "Restricted views limit dataset access to only the rows that a user has
permission to see"; "the restricted view can be used as the backing data
source for an object type". Không dùng được làm input transform; policy chỉ
lọc lúc đọc, "does not extend to functions, actions, AIP Logic, OSDK
responses, writeback operations, or exports"
([Restricted views](https://www.palantir.com/docs/foundry/security/restricted-views/)).

---

## 4. Ontology layer

### 4.1 Object type và object

- "An **object type** is the schema definition of a real-world entity or
event." Object là một instance
([Object types overview](https://www.palantir.com/docs/foundry/object-link-types/object-types-overview/)).
"One row = one object"
([summary](https://www.palantir.com/docs/foundry/getting-started/foundry-platform-summary-llm/)).
- Lưu ý: Palantir mô hình hóa cả *event* (ví dụ một lần QC inspection) thành
object type, không chỉ thực thể bền vững.

### 4.2 Properties và base types

- "A **property** ... is the schema definition of a characteristic".
- Base types: String, Integer, Short, Long, Byte, Boolean, Float, Double,
Decimal, Date, Timestamp, Array, Struct, Geopoint, Geoshape, Vector,
Marking, Cipher, Media Reference, Time Series, Geotemporal Series,
Attachment
([Properties overview](https://www.palantir.com/docs/foundry/object-link-types/properties-overview/)).
- Ràng buộc: Array không chứa null, không có array của Vector/Time series;
Struct không lồng nhau, field không là array; Geopoint lưu
`latitude,longitude`; "All field types are valid base types except for
`Map` and `Binary` types"; "Object types with media reference properties are
backed by a dataset"
([Properties overview](https://www.palantir.com/docs/foundry/object-link-types/properties-overview/),
[Base types](https://www.palantir.com/docs/foundry/object-link-types/base-types/)).
- **Time series properties (TSP):** dữ liệu chuỗi thời gian gắn với object;
"The time series sync is a resource backed by a dataset or a stream that
indexes time series data". Hai mẫu: TSP trực tiếp trên object type (thêm
cột), hoặc *sensor object type* link tới *root object* (mỗi sensor một
series, lưu metadata đơn vị/interpolation)
([Time series overview](https://www.palantir.com/docs/foundry/time-series/time-series-overview/)).
Đây là cách đưa IoT (máy may, đếm sản lượng) vào: SewingLine là root,
Machine/Sensor là sensor object.
- **Edit-only properties:** "always accept user edits regardless of
timestamps"
([How user edits are applied](https://www.palantir.com/docs/foundry/object-edits/how-edits-applied/)).
Cách khai báo cụ thể: \[chưa xác minh\].

### 4.3 Shared properties và Value types

- **Shared property:** "a property that can be used on multiple object
types"; chia sẻ *metadata*, không chia sẻ dữ liệu
([Shared properties](https://www.palantir.com/docs/foundry/object-link-types/shared-property-overview/)).
- **Interface properties** "can be defined locally on the interface
(recommended) or using shared properties"
([Interfaces](https://www.palantir.com/docs/foundry/interfaces/interface-overview/)).
- **Value type:** "semantic wrappers around a field type" với ràng buộc (ví
dụ regex email), có version, có quyền, dùng lại qua pipelines và object
types; chỉ dùng trong space định nghĩa nó; không có trên Default ontology
([Value types](https://www.palantir.com/docs/foundry/object-link-types/value-types-overview/)).
Danh sách constraint (range/enum): \[chưa xác minh\].

### 4.4 Link types

- "A link type is the schema definition of a relationship between two object
types"; một link type duyệt được hai chiều (không cần reverse link); có thể
self-link; nhiều link types giữa cùng hai object types; **không link xuyên
ontology**
([Link types overview](https://www.palantir.com/docs/foundry/object-link-types/link-types-overview/)).
- **Cardinality** ([Create a link type](https://www.palantir.com/docs/foundry/object-link-types/create-link-type/)):
  - *One-to-one*: "the one-to-one cardinality is not enforced" (chỉ là ý
  định).
  - *One-to-many / many-to-one*: qua **foreign key** property trỏ tới PK của
  object type kia.
  - *Many-to-many*: cần **join table dataset** chứa cột khớp PK của cả hai
  bên; cần backing datasource để user edit link M:N.
  - *Object-backed link*: một object type trung gian (ví dụ `Flight Manifest`) mang metadata của quan hệ; yêu cầu hai link many-to-one tới
  object trung gian.
- **Gotchas:** một datasource không back được hai link types
(`Phonograph2:DatasetAndBranchAlreadyRegistered`); tạo/xóa link 1:N trong
action phải qua rule Modify object (đổi FK)
([Action rules](https://www.palantir.com/docs/foundry/action-types/rules/)).

### 4.5 Interfaces

- "An interface is an Ontology type that describes the shape of an object
type and its capabilities"; không instantiate trực tiếp; một object type
implement nhiều interface; workflow viết trên interface tự tương thích với
object type mới implement nó. Giới hạn: searchable interface tối đa 90
object types, non-searchable 5.000; permission qua Ontology roles
([Interfaces](https://www.palantir.com/docs/foundry/interfaces/interface-overview/)).

### 4.6 Object sets

- "A collection of objects, usually from a filter or search"
([summary](https://www.palantir.com/docs/foundry/getting-started/foundry-platform-summary-llm/)).

### 4.7 Action types

- "An action type is the definition of a set of changes or edits to objects,
property values, and links" + side effects; "An action is a single
transaction". Sau commit, thay đổi hiện trong mọi app
([Action types overview](https://www.palantir.com/docs/foundry/action-types/overview/)).
- **Rules** ([Rules](https://www.palantir.com/docs/foundry/action-types/rules/)):
  - Ontology rules: Create object, Modify object(s), Create or modify,
  Delete, Create link(s) / Delete link (M:N), **Function rule**, 6 interface
  rules.
  - Side-effect rules: Notification, Webhook, Schedule (trigger build).
  - Gotchas: Function rule "When this rule is present, no other rule may be
  configured"; thứ tự rule ảnh hưởng kết quả; không modify/delete object vừa
  tạo trong cùng action.
- **Parameters:** input của action (có default, dropdown filter, override...)
— chỉ thấy danh mục trang, chi tiết \[chưa xác minh\].
- **Submission criteria:** "Actions can only be submitted if all the
submission criteria are met"; điều kiện trên current user (group,
attributes), parameters, execution context (Scenario); có toán tử logic
lồng nhau và failure message riêng. Gotcha: tránh `NOT` với group/marking/
organization vì scoped token có thể thiếu attribute
([Submission criteria](https://www.palantir.com/docs/foundry/action-types/submission-criteria/)).
- **Webhooks trong action** ([Webhooks](https://www.palantir.com/docs/foundry/action-types/webhooks/)):
  - *Writeback*: chạy **trước** edits; "if the webhook execution fails, no
  other changes will be made"; tối đa một writeback webhook mỗi action;
  output dùng được cho rule sau. Vẫn có rủi ro "external request may succeed
  but Ontology changes could fail".
  - *Side effect*: chạy sau, best-effort, không báo lỗi cho user, không có
  thứ tự.
- **Function-backed actions**: action dùng Function rule để biểu đạt edit
phức tạp nhiều object
([Functions overview](https://www.palantir.com/docs/foundry/functions/overview/)).
- Có action log, undo/revert, branching action types, metrics (danh mục trang
trong [Action types overview](https://www.palantir.com/docs/foundry/action-types/overview/)).

### 4.8 Functions

- "Functions enable code authors to write logic that can be executed quickly
in operational contexts"; chạy server-side; đọc properties, duyệt links,
tạo Ontology edits; ngôn ngữ TypeScript (v1, v2) và Python. Dùng trong
Workshop (trả object set / biến, cột derived), function-backed actions,
Slate, Quiver, Pipeline Builder
([Functions overview](https://www.palantir.com/docs/foundry/functions/overview/)).
Phân biệt serverless vs deployed, giới hạn cụ thể: \[chưa xác minh\].

### 4.9 Ontology Manager, branching, proposals

- Ontology Manager là nơi cấu hình object/link/action types, datasources,
edits, reindex (được nhắc khắp các trang trên).
- Ontology tích hợp Global Branching; ontology branch kiểu cũ đang bị loại
bỏ; khi tạo Global Branching proposal sẽ tự sinh ontology proposal; merge
chỉ vào main; proposals mặc định tắt, admin phải bật — **từ search
snippet** của
[Branching the ontology](https://palantir.com/docs/foundry/ontologies/branching-ontology/)
và
[Ontology proposals](https://palantir.com/docs/foundry/ontologies/ontologies-proposals),
chưa đọc trực tiếp từng trang.

### 4.10 Marketplace / DevOps (đóng gói ontology)

- Product là tập resources đóng gói để cài; object type đóng gói cùng product
với backing dataset; action type dùng Function đóng gói cùng Function;
**không đóng gói được object data hay edits**; object type streaming hoặc
không datasource chưa hỗ trợ; có install prefix đổi tên types — **từ search
snippet**
([Add object and link types to a Marketplace product](https://palantir.com/docs/foundry/object-link-types/marketplace-ontology-types/),
[DevOps core concepts](https://palantir.com/docs/foundry/devops/core-concepts/)).
Restricted view policy đóng gói được nhưng không kèm dữ liệu / groups
([Restricted views](https://www.palantir.com/docs/foundry/security/restricted-views/)).

---

## 5. Security & governance


| Khái niệm                                | Định nghĩa / vai trò                                                                                                                                                                                                                                                      | Nguồn                                                                                                              |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| **Space** (trước là namespace)           | Chứa các project dùng chung một ontology; bị giới hạn bởi organization                                                                                                                                                                                                    | [Orgs & spaces](https://www.palantir.com/docs/foundry/security/orgs-and-namespaces/)                               |
| **Project**                              | "the primary boundary for discretionary role grants"; dùng dữ liệu project khác qua file references                                                                                                                                                                       | [Projects and roles](https://www.palantir.com/docs/foundry/security/projects-and-roles/)                           |
| **Roles**                                | Owner > Editor > Viewer > Discoverer; khuyên cấp ở cấp project, qua groups; kế thừa xuống con                                                                                                                                                                             | [Projects and roles](https://www.palantir.com/docs/foundry/security/projects-and-roles/)                           |
| **Organization**                         | "enforce strict silos"; mandatory control; áp cho spaces, ontologies, projects, users, groups (không áp cho từng file); user thuộc một org, guest ở org khác                                                                                                              | [Orgs & spaces](https://www.palantir.com/docs/foundry/security/orgs-and-namespaces/)                               |
| **Marking**                              | Mandatory, conjunctive ("must be a member of all the markings"); "inherited along both the file hierarchy and direct dependencies"; "Restricting access to a dataset always restricts access to any data derived from it"; bỏ marking chỉ trong transform với quyền riêng | [Markings](https://www.palantir.com/docs/foundry/security/markings/)                                               |
| **Restricted view**                      | Row-level qua granular policies; back được object type; chỉ lọc lúc đọc                                                                                                                                                                                                   | [Restricted views](https://www.palantir.com/docs/foundry/security/restricted-views/)                               |
| **Object / property security policy**    | Row-level + column-level = cell-level trên object type; user không cần Viewer trên datasource; property bị chặn hiện null; PK không được thuộc property policy; chỉ enforce lúc đọc                                                                                       | [Object & property policies](https://www.palantir.com/docs/foundry/object-permissioning/object-security-policies/) |
| **Ontology permissions (project-based)** | Thay mô hình cũ (ontology roles, datasource-derived); quyền trên *schema* tách khỏi quyền trên *dữ liệu instance*                                                                                                                                                         | [Ontology permissions](https://www.palantir.com/docs/foundry/object-permissioning/ontology-permissions/)           |


**Quyền đi từ dataset sang object như thế nào:**

- Với *data source policies* (mặc định truyền thống): "Object instance
visibility is governed by the permissions on the backing data source" → user
cần quyền trên cả object type lẫn datasource.
- Với *object & property security policies*: visibility do policy trên object
type quyết định, độc lập datasource
([Ontology permissions](https://www.palantir.com/docs/foundry/object-permissioning/ontology-permissions/)).
- Markings đi theo lineage: dataset ERP gắn marking "Giá vốn" thì mọi dataset
dẫn xuất (và object backed bởi chúng) kế thừa, trừ khi transform chủ động
bỏ marking
([Markings](https://www.palantir.com/docs/foundry/security/markings/)).
- **Gotcha xuyên suốt:** row/column controls (RV, object policies) không đi
theo dữ liệu ra export / OSDK payload / materialization → Palantir khuyên
kết hợp markings
([OSDK overview](https://www.palantir.com/docs/foundry/ontology-sdk/overview/),
[Materializations](https://www.palantir.com/docs/foundry/object-edits/materializations/)).

---

## 6. Application & AI layer (tóm tắt)

- **Workshop:** "enables application builders to create interactive and
high-quality applications for operational users", dùng object layer làm
building block; Actions cho writeback, Functions cho logic
([Workshop](https://www.palantir.com/docs/foundry/workshop/overview/)).
- **Object Explorer:** tìm kiếm / phân tích object không cần code, so sánh
object sets, chạy bulk Actions
([Object Explorer](https://www.palantir.com/docs/foundry/object-explorer/overview/)).
- **Quiver:** "point-and-click interface to perform data analysis on object
and time series data from the Ontology"; ghi quyết định về Ontology qua
Actions
([Quiver](https://www.palantir.com/docs/foundry/quiver/overview/)).
- **Slate \[Legacy\]:** app framework kéo-thả với CSS/JS
([summary](https://www.palantir.com/docs/foundry/getting-started/foundry-platform-summary-llm/)).
- **OSDK:** "allows you to access the full power of the Ontology" từ môi
trường dev riêng; npm (TS), pip/Conda (Python), Maven (Java), OpenAPI; type
sinh từ ontology; token scoped tới các entity cần; quản lý trong Developer
Console
([OSDK overview](https://www.palantir.com/docs/foundry/ontology-sdk/overview/)).
Repo chính thức TypeScript: [github.com/palantir/osdk-ts](https://github.com/palantir/osdk-ts)
(`@osdk/client`, `@osdk/api`, `@osdk/oauth`, `@osdk/foundry-sdk-generator`).
- **Ontology SQL:** "Foundry's SQL query engine for ontology objects" —
Spark SQL `SELECT` trên object types, M:N links, interfaces; read-only; ≤
10.000 rows; timeout 20 giây; chỉ OSv2; không trộn objects và datasets;
link 1:N join trực tiếp, M:N phải định nghĩa trong Ontology Manager
([Ontology SQL](https://www.palantir.com/docs/foundry/sql-warehousing/ontology-sql)).
Trạng thái beta: search snippet nói beta, phần thân trang đọc được không
nói → \[chưa xác minh\].
- **Automate:** "single entry point for all business automation"; điều kiện
theo thời gian / object data / dataset; hiệu ứng: Actions, AIP Logic,
Functions, notifications
([Automate](https://www.palantir.com/docs/foundry/automate/overview/)).
- **AIP Logic:** "a no-code development environment for building, testing,
and releasing functions powered by LLMs"; input là objects/text, output là
objects/strings hoặc Ontology edits; có thể tự động "applied or staged for
human review"
([AIP Logic](https://www.palantir.com/docs/foundry/logic/overview/)).
- **AIP Chatbot Studio** (trước gọi là AIP Agent Studio; AIP Agents → AIP
Chatbots): assistant "powered by large language models (LLMs), the
Ontology, documents, and custom tools"; deploy trong Workshop hoặc qua
OSDK/API
([Chatbot Studio overview](https://www.palantir.com/docs/foundry/agent-studio/overview/)).
**Tools:** Action (chạy tự động hoặc sau xác nhận user), Object query (giới
hạn trong object types cấu hình), Function (gồm AIP Logic), Update
application variable, Command, Request clarification, Ontology semantic
search (legacy). Native tool calling chỉ với một số model
([Tools](https://www.palantir.com/docs/foundry/agent-studio/tools/)).
- **AIP Evals:** môi trường test cho Logic functions, chatbot functions, code
functions ("including pro-code agents"), Agent Stack agents; test cases
(input + expected output), evaluation functions, metrics so sánh giữa các
run
([AIP Evals](https://www.palantir.com/docs/foundry/aip-evals/overview/)).

**LLM dùng Ontology thế nào (tóm):** LLM không đọc thẳng dataset; nó gọi
*tools* bị giới hạn bởi Ontology: object query (đọc), function (logic), action
(ghi có kiểm soát, qua submission criteria + quyền), và mọi thứ chạy dưới
security model của user
([Chatbot Studio overview](https://www.palantir.com/docs/foundry/agent-studio/overview/),
[Tools](https://www.palantir.com/docs/foundry/agent-studio/tools/)).

---

## 7. Sơ đồ luồng end-to-end

```mermaid
flowchart LR
  subgraph SRC["Source systems"]
    ERP["ERP (SQL)"]
    MES["MES (SQL / CDC)"]
    XLS["QC Excel / CSV"]
    IOT["IoT / máy may"]
  end

  subgraph DC["Data Connection"]
    S1["Source + Foundry worker<br/>(direct / secure tunnel)"]
    BS["Batch sync<br/>table / file, incremental"]
    CDC["CDC / streaming sync"]
    VT["Virtual table"]
  end

  subgraph DL["Data layer"]
    RAW["Raw datasets / streams<br/>(transactions, branches)"]
    TR["Pipeline Builder / Code Repo<br/>transforms + expectations"]
    CLEAN["Clean datasets<br/>(1 row = 1 object, PK unique)"]
    RV["Restricted views"]
  end

  subgraph ONT["Ontology (OSv2)"]
    FUN["Object Data Funnel<br/>changelog → merge edits → index → hydrate"]
    OBJ["Object types + link types<br/>interfaces, time series"]
    ACT["Action types<br/>rules, criteria, side effects"]
    FN["Functions / AIP Logic"]
    MAT["Materializations<br/>(source + edits)"]
  end

  subgraph APP["Apps & AI"]
    WS["Workshop / Object Explorer / Quiver"]
    OSDK["OSDK / Ontology SQL"]
    AG["AIP Chatbot (tools)"]
    AUTO["Automate"]
  end

  ERP --> S1
  MES --> S1
  XLS --> S1
  IOT --> CDC
  S1 --> BS --> RAW
  S1 --> CDC --> RAW
  S1 --> VT --> FUN
  RAW --> TR --> CLEAN
  CLEAN --> RV --> FUN
  CLEAN --> FUN
  FUN --> OBJ
  OBJ --> WS
  OBJ --> OSDK
  OBJ --> AG
  OBJ --> AUTO
  WS -- "submit action" --> ACT
  AG -- "action tool" --> ACT
  AUTO --> ACT
  FN --> ACT
  ACT -- "user edits (ngay lập tức)" --> FUN
  ACT -- "writeback webhook (trước edit)" --> ERP
  FUN --> MAT --> TR
  CLEAN -. "table export" .-> ERP
```

Ghi chú: mũi tên "Virtual table → Funnel" thể hiện việc object có thể back
trực tiếp bởi virtual table
([Virtual tables](https://www.palantir.com/docs/foundry/data-integration/virtual-tables/)).
Vị trí cụ thể của Funnel với virtual tables trong kiến trúc nội bộ là giản
lược, \[chưa xác minh\].

---

## 8. Bảng đối chiếu RDF/OWL ↔ Palantir


| RDF/OWL                                              | Palantir Foundry                                                                        | Chỗ analogy gãy                                                                                                                                                                                                                       |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `owl:Class`                                          | Object type                                                                             | Object type là *schema cứng gắn với datasource*, không phải tập hợp logic; không có subclass / suy luận phân lớp. Gần nhất với phân cấp là **interface**.                                                                             |
| `rdfs:subClassOf`                                    | Interface (object type implements interface)                                            | Interface không phải lớp cha có instance; không có kế thừa nhiều tầng hay suy luận transitive.                                                                                                                                        |
| Individual (`owl:NamedIndividual`)                   | Object (một row)                                                                        | Object *phải* có primary key duy nhất từ dữ liệu; IRI toàn cục ≠ PK cục bộ trong object type.                                                                                                                                         |
| `owl:DatatypeProperty`                               | Property (base type)                                                                    | Property thuộc về *một* object type (trừ shared property); không có domain/range tự do; kiểu phong phú hơn (time series, geo, media, vector).                                                                                         |
| `owl:ObjectProperty`                                 | Link type                                                                               | Link type luôn hai chiều và có cardinality khai báo (1:1 không enforce); quan hệ có thuộc tính → *object-backed link* (tương tự reification / n-ary relation pattern). Không có transitive/symmetric/inverse property characteristic. |
| `owl:inverseOf`                                      | Hai "side" của cùng một link type                                                       | Không cần khai báo riêng.                                                                                                                                                                                                             |
| Datatype restriction / `rdfs:Datatype` tự định nghĩa | Value type                                                                              | Value type là ràng buộc validation (regex...), không phải suy luận.                                                                                                                                                                   |
| `owl:Restriction` (cardinality, someValuesFrom)      | (không có tương đương trực tiếp) — kiểm tra bằng data expectations, submission criteria | OWL là open-world, Foundry là closed-world, validation thay vì suy luận.                                                                                                                                                              |
| SHACL shapes                                         | Data expectations, submission criteria, value types                                     | Gần SHACL hơn OWL; nhưng phân tán ở nhiều tầng.                                                                                                                                                                                       |
| ABox (instance data)                                 | Datasets → Funnel → object databases                                                    | Trong RDF, instance là triple trong graph; ở Foundry là hàng trong dataset được index.                                                                                                                                                |
| SPARQL                                               | Object Set Service, Ontology SQL, OSDK, Search Around                                   | Ontology SQL giới hạn 10.000 hàng, read-only; không có path query tùy ý như SPARQL property paths.                                                                                                                                    |
| Named graph / versioning ontology                    | Dataset transactions + Global Branching + proposals                                     | RDF không có mô hình "commit/branch" chuẩn.                                                                                                                                                                                           |
| **(không có)**                                       | **Action type**                                                                         | OWL không mô hình hóa *thay đổi* có kiểm soát, tham số, quyền, side effect. Đây là khác biệt lớn nhất.                                                                                                                                |
| **(không có)**                                       | Function, AIP Logic                                                                     | Logic nghiệp vụ là code, không phải rule suy luận (khác SWRL).                                                                                                                                                                        |
| **(không có)**                                       | Datasource mapping, Funnel, user edits + conflict resolution                            | OWL không nói gì về dữ liệu đến từ đâu hay merge thế nào.                                                                                                                                                                             |
| **(không có)**                                       | Markings, object security policies                                                      | OWL không có access control.                                                                                                                                                                                                          |
| Reasoner (HermiT, Pellet)                            | **(không có)**                                                                          | Foundry không suy luận lớp hay quan hệ ngầm; mọi thứ phải được tính trong pipeline hoặc function.                                                                                                                                     |


Kết luận ngắn: ontology OWL đang làm hữu ích như **mô hình khái niệm**
(chọn object types, link types, đặt tên), nhưng phần OWL không có — datasource,
PK, edits, actions, security — mới là phần chiếm phần lớn công sức khi làm
operational ontology.

---

## 9. Ví dụ minh họa cho xưởng may

> **Đây là thiết kế minh họa do người viết đề xuất, KHÔNG lấy từ Palantir.**
> Tên object types, cột, action types đều là giả định, chỉ áp dụng các khái
> niệm Palantir đã dẫn ở trên.

### 9.1 Sources → raw datasets


| Hệ thống                              | Source / ingestion                                                                                                     | Raw dataset                                              | Transaction            |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ---------------------- |
| ERP (SQL Server) đơn hàng, style, BOM | Foundry worker + secure tunnel; table batch sync (incremental theo `updated_at` cho order lines; snapshot cho BOM nhỏ) | `raw_erp_sales_order`, `raw_erp_style`, `raw_erp_bom`    | APPEND / SNAPSHOT      |
| MES sản lượng chuyền may              | CDC sync (nếu DB hỗ trợ CDC) → stream; hoặc table batch sync mỗi 15 phút                                               | `raw_mes_line_output` (stream có PK, ordering, deletion) | stream / APPEND        |
| QC Excel do QC đẩy vào share folder   | File batch sync → dataset không schema; transform parse Excel                                                          | `raw_qc_files` → `qc_inspection_parsed`                  | SNAPSHOT file / APPEND |
| Bộ đếm IoT trên máy may               | Streaming sync / listener                                                                                              | `stream_machine_counter`                                 | stream                 |


### 9.2 Transforms (Pipeline Builder hoặc Python)

- Chuẩn hóa mã style, size, color; sinh **PK deterministic**:
`production_order_id = erp_po_no`, `sku_id = style_code|color|size`,
`qc_inspection_id = file_name|sheet|row` (hoặc mã phiếu QC nếu có).
- Data expectations: PK unique, `qty >= 0`, `line_id` thuộc danh mục chuyền.
- Dedup MES bằng View có PK + resolution column `event_ts`.
- Restricted view cho bảng chi phí BOM (chỉ phòng kế hoạch / kế toán thấy cột
giá vốn) hoặc dùng property security policy.

### 9.3 Object types


| Object type       | Backing                                                | PK                        | Ghi chú                                                              |
| ----------------- | ------------------------------------------------------ | ------------------------- | -------------------------------------------------------------------- |
| `Buyer`           | `clean_buyer`                                          | `buyerCode`               |                                                                      |
| `ProductionOrder` | MDO: `clean_po_header` (ERP) + `clean_po_status` (MES) | `productionOrderId`       | Column-wise MDO; trạng thái `status`, `assignedLineId` cho phép edit |
| `Style`           | `clean_style`                                          | `styleCode`               |                                                                      |
| `Sku`             | `clean_sku`                                            | `skuId`                   |                                                                      |
| `Material`        | `clean_material`                                       | `materialCode`            | vải / phụ liệu                                                       |
| `BomLine`         | `clean_bom_line`                                       | `styleCode\|materialCode` | object-backed link Style ↔ Material với `qtyPerGarment`              |
| `CutLot`          | `clean_cut_lot`                                        | `cutLotId`                |                                                                      |
| `SewingLine`      | `clean_sewing_line`                                    | `lineId`                  | TSP `outputPerHour` từ time series sync (IoT/MES)                    |
| `QcInspection`    | `clean_qc_inspection`                                  | `qcInspectionId`          | event object; media reference ảnh lỗi                                |
| `QcHold`          | không datasource (tạo bằng action)                     | sinh trong action         | phải nằm trong project + object security policy                      |
| `Shipment`        | `clean_shipment`                                       | `shipmentId`              |                                                                      |


Interface gợi ý: `WorkUnit` (shared: `status`, `plannedQty`, `actualQty`) do
`ProductionOrder`, `CutLot` implement → một màn hình WIP dùng chung.

### 9.4 Link types

- `Buyer` 1:N `ProductionOrder` (FK `buyerCode`).
- `ProductionOrder` N:1 `Style`; `Style` 1:N `Sku`.
- `Style` M:N `Material` qua object-backed `BomLine`.
- `ProductionOrder` 1:N `CutLot`; `CutLot` N:1 `SewingLine` (FK
`assignedLineId`).
- `QcInspection` N:1 `CutLot`, N:1 `SewingLine`.
- `ProductionOrder` M:N `Shipment` (join table `po_shipment`).

### 9.5 Action types

1. **`reassignSewingLine`** — params: `cutLot` (object ref), `newLine`
 (object ref), `reason` (string enum). Rules: Modify object (`CutLot.  assignedLineId` — vì link 1:N phải đổi FK). Submission criteria: user thuộc
 group "Planning"; `newLine.status == "ACTIVE"`. Side effect: notification
 cho tổ trưởng chuyền cũ và mới. Writeback webhook (tùy chọn) → API MES để
 MES biết lot đã chuyển chuyền; nếu MES từ chối thì action không áp edit.
2. **`holdLotForQc`** — params: `cutLot`, `defectCode`, `note`. Rules:
 Create object `QcHold`; Modify `CutLot.status = "ON_HOLD"`. Submission
 criteria: user thuộc group "QC". Side effect webhook báo ERP chặn xuất
 hàng.
3. **`releaseQcHold`** — function-backed (TypeScript/Python) vì cần kiểm tra
 tất cả `QcInspection` gần nhất của lot đều PASS trước khi đổi trạng thái.

### 9.6 Vòng lặp dữ liệu và rủi ro cần nhớ

- `CutLot.assignedLineId` vừa đến từ MES vừa bị user sửa → với "Apply user
edits", sau khi planner reassign, **mọi cập nhật sau đó từ MES cho property
này bị bỏ qua**. Nếu MES là nguồn sự thật dài hạn, cân nhắc "Apply most
recent value" (cần timestamp property) hoặc để writeback webhook cập nhật MES
để hai bên đồng bộ.
- KPI (hiệu suất chuyền, tỷ lệ lỗi) tính từ **materialization** của
`CutLot`/`QcHold` → transform → dataset KPI → object `LineDailyKpi`.
- Nếu `SewingLine` sản lượng đi qua stream → object type streaming **không
cho user edits**; giữ các property sửa tay ở object type khác.
- Agent: AIP Chatbot với tool Object query (`CutLot`, `SewingLine`,
`QcInspection`) + Action `holdLotForQc` ở chế độ **cần user xác nhận**; đánh
giá bằng AIP Evals với test cases từ các ca hold lịch sử.

---

## 10. Học / build tiếp theo (khuyến nghị, không phải fact có nguồn)

> **Phần này là khuyến nghị của người viết**, không lấy từ tài liệu Palantir.

1. **Data layer kiểu Foundry bằng open tools:** ingest bằng Python/Airbyte
 hoặc Debezium (CDC từ SQL Server/Postgres) → lưu Parquet/Iceberg hoặc
 DuckDB; transform bằng **dbt** (dbt tests ≈ data expectations, dbt lineage ≈
 Data Lineage, snapshot/incremental models ≈ SNAPSHOT/APPEND). Lakehouse
 có branching: thử lakeFS hoặc Nessie cho Iceberg để hiểu "dataset branch".
2. **"Funnel" mini:** một job đọc bảng clean, kiểm PK unique, merge với bảng
 `edits` (PK, property, value, edited\_at, user) theo chiến lược "user edit
 wins" hoặc "latest timestamp wins", rồi ghi vào **Postgres** (bảng/objects
   - bảng link) hoặc graph store (Neo4j, hoặc RDF store như GraphDB/Fuseki để
    giữ ontology OWL hiện có). Sinh "materialization" = view/bảng merged.
3. **Ontology metadata:** mô tả object types / link types / action types trong
 YAML hoặc lấy từ OWL hiện có (owl:Class → bảng, ObjectProperty → FK/join
 table) và sinh schema Postgres + Pydantic models tự động.
4. **Actions API:** FastAPI với mỗi action = endpoint có parameters (Pydantic),
 submission criteria (check quyền + điều kiện), rules (transaction SQL),
 writeback webhook gọi ERP/MES *trước* commit, side effects sau commit, và
 bảng action log.
5. **LLM tool-calling:** expose `query_objects`, `get_links`, và từng action
 như một tool (JSON schema từ Pydantic); action ghi phải có bước xác nhận
 người dùng; viết bộ eval nhỏ (input → expected action/params).
6. Thứ tự gợi ý: (a) pipeline ERP orders + BOM → clean tables với PK test;
 (b) object/link schema trong Postgres; (c) một action `holdLotForQc` có log;
 (d) edits merge + materialization; (e) agent gọi tools.

---

## Claims chưa xác minh được (tổng hợp)

- Chi tiết Listeners (HTTPS/WebSocket/Email) — chỉ thấy tên trong mục lục và
platform summary.
- Danh sách trigger types / build targets của Schedules.
- Điều kiện fallback về non-incremental và yêu cầu input APPEND của
incremental transforms.
- Chi tiết data expectations (WARN/FAIL, check toàn dataset) — chỉ từ search
snippet.
- Giới hạn 2 MB/s mỗi object type cho streaming indexing — chỉ từ search
snippet trang FAQ.
- Trạng thái beta của Ontology SQL và của conflict strategy "Apply most recent
value" — nguồn mâu thuẫn / không nói.
- Views (union/dedup) có back trực tiếp object type được không — trang không
nói.
- Mâu thuẫn bề ngoài: backing datasource "cannot contain ... StructType
columns" vs. struct property "created from struct type dataset columns".
- Chi tiết ontology proposals, Marketplace packaging — chỉ từ search snippet.
- Parameters của action types, edit-only properties, constraints của value
types, serverless vs deployed functions — chưa đọc trang riêng.
- Ingestion Excel cụ thể (parse sheet) — không tìm trang riêng; ví dụ §9 giả
định file batch sync + transform parse.

---

## Sources

Primary (palantir.com/docs, github.com/palantir):

- [Foundry platform summary for LLMs](https://www.palantir.com/docs/foundry/getting-started/foundry-platform-summary-llm/)
- [Data Connection core concepts](https://www.palantir.com/docs/foundry/data-connection/core-concepts/)
- [Data Connection architecture](https://www.palantir.com/docs/foundry/data-connection/architecture/)
- [Set up an agent](https://www.palantir.com/docs/foundry/data-connection/set-up-agent/)
- [Set up a sync](https://www.palantir.com/docs/foundry/data-connection/set-up-sync/)
- [Compute modes](https://www.palantir.com/docs/foundry/data-connection/compute-modes/)
- [Exports](https://www.palantir.com/docs/foundry/data-connection/export-overview/)
- [Datasets](https://www.palantir.com/docs/foundry/data-integration/datasets/)
- [Change data capture](https://www.palantir.com/docs/foundry/data-integration/change-data-capture/)
- [Virtual tables](https://www.palantir.com/docs/foundry/data-integration/virtual-tables/)
- [Streams](https://www.palantir.com/docs/foundry/data-integration/streams/)
- [Views](https://www.palantir.com/docs/foundry/data-integration/views/)
- [Branching (datasets)](https://www.palantir.com/docs/foundry/data-integration/branching/)
- [Builds](https://www.palantir.com/docs/foundry/data-integration/builds/)
- [Schedules](https://www.palantir.com/docs/foundry/data-integration/schedules/)
- [Health checks](https://www.palantir.com/docs/foundry/data-integration/health-checks/)
- [Define data expectations](https://palantir.com/docs/foundry/maintaining-pipelines/define-data-expectations/) (search snippet)
- [Data expectations reference](https://palantir.com/docs/foundry/transforms-python/data-expectations-reference/) (search snippet)
- [Incremental transforms (Python)](https://www.palantir.com/docs/foundry/transforms-python/incremental-overview/)
- [Pipeline Builder overview](https://www.palantir.com/docs/foundry/pipeline-builder/overview/)
- [Data Lineage overview](https://www.palantir.com/docs/foundry/data-lineage/overview/)
- [Global Branching core concepts](https://www.palantir.com/docs/foundry/global-branching/core-concepts)
- [Branching lifecycle](https://palantir.com/docs/foundry/foundry-branching/branching-lifecycle-usage)
- [Branching the ontology](https://palantir.com/docs/foundry/ontologies/branching-ontology/) (search snippet)
- [Ontology proposals](https://palantir.com/docs/foundry/ontologies/ontologies-proposals) (search snippet)
- [Ontology architecture (backend overview)](https://www.palantir.com/docs/foundry/object-backend/overview/)
- [Funnel batch pipelines](https://www.palantir.com/docs/foundry/object-indexing/funnel-batch-pipelines/)
- [Funnel streaming pipelines](https://www.palantir.com/docs/foundry/object-indexing/funnel-streaming-pipelines/)
- [Object indexing FAQ](https://palantir.com/docs/foundry/object-indexing/faq/) (search snippet)
- [Direct datasources \[Beta\]](https://www.palantir.com/docs/foundry/object-indexing/direct-datasources/)
- [How user edits are applied](https://www.palantir.com/docs/foundry/object-edits/how-edits-applied/)
- [Materializations](https://www.palantir.com/docs/foundry/object-edits/materializations/)
- [Object types overview](https://www.palantir.com/docs/foundry/object-link-types/object-types-overview/)
- [Create an object type](https://www.palantir.com/docs/foundry/object-link-types/create-object-type/)
- [Properties overview](https://www.palantir.com/docs/foundry/object-link-types/properties-overview/)
- [Base types](https://www.palantir.com/docs/foundry/object-link-types/base-types/)
- [Shared properties](https://www.palantir.com/docs/foundry/object-link-types/shared-property-overview/)
- [Value types](https://www.palantir.com/docs/foundry/object-link-types/value-types-overview/)
- [Link types overview](https://www.palantir.com/docs/foundry/object-link-types/link-types-overview/)
- [Create a link type](https://www.palantir.com/docs/foundry/object-link-types/create-link-type/)
- [Interfaces overview](https://www.palantir.com/docs/foundry/interfaces/interface-overview/)
- [Time series overview](https://www.palantir.com/docs/foundry/time-series/time-series-overview/)
- [Action types overview](https://www.palantir.com/docs/foundry/action-types/overview/)
- [Action rules](https://www.palantir.com/docs/foundry/action-types/rules/)
- [Action webhooks](https://www.palantir.com/docs/foundry/action-types/webhooks/)
- [Submission criteria](https://www.palantir.com/docs/foundry/action-types/submission-criteria/)
- [Functions overview](https://www.palantir.com/docs/foundry/functions/overview/)
- [Add object and link types to a Marketplace product](https://palantir.com/docs/foundry/object-link-types/marketplace-ontology-types/) (search snippet)
- [DevOps core concepts](https://palantir.com/docs/foundry/devops/core-concepts/) (search snippet)
- [Markings](https://www.palantir.com/docs/foundry/security/markings/)
- [Projects and roles](https://www.palantir.com/docs/foundry/security/projects-and-roles/)
- [Organizations and spaces](https://www.palantir.com/docs/foundry/security/orgs-and-namespaces/)
- [Restricted views](https://www.palantir.com/docs/foundry/security/restricted-views/)
- [Object and property security policies](https://www.palantir.com/docs/foundry/object-permissioning/object-security-policies/)
- [Ontology permissions](https://www.palantir.com/docs/foundry/object-permissioning/ontology-permissions/)
- [Multi-datasource object types](https://www.palantir.com/docs/foundry/object-permissioning/multi-datasource-objects/)
- [Workshop overview](https://www.palantir.com/docs/foundry/workshop/overview/)
- [Object Explorer overview](https://www.palantir.com/docs/foundry/object-explorer/overview/)
- [Quiver overview](https://www.palantir.com/docs/foundry/quiver/overview/)
- [Automate overview](https://www.palantir.com/docs/foundry/automate/overview/)
- [OSDK overview](https://www.palantir.com/docs/foundry/ontology-sdk/overview/)
- [Ontology SQL](https://www.palantir.com/docs/foundry/sql-warehousing/ontology-sql)
- [AIP Logic overview](https://www.palantir.com/docs/foundry/logic/overview/)
- [AIP Chatbot Studio overview](https://www.palantir.com/docs/foundry/agent-studio/overview/)
- [AIP Chatbot Studio tools](https://www.palantir.com/docs/foundry/agent-studio/tools/)
- [AIP Evals overview](https://www.palantir.com/docs/foundry/aip-evals/overview/)
- [github.com/palantir/osdk-ts](https://github.com/palantir/osdk-ts)

Secondary:

- [Palantir Community: conflict resolution strategies thread](https://community.palantir.com/t/introducing-conflict-resolution-strategies-for-ontology-user-edits-and-datasource-updates-ga/346) (user posts)