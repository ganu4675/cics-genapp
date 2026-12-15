# GenApp detailed technical analysis · v1.0

Frozen baseline for implementation and verification. Source is [ganu4675/cics-genapp at f6f3f4b](https://github.com/ganu4675/cics-genapp/tree/f6f3f4b2580d31b7d8dcc31ce3e3676f4cceaaaa). The fork had no Devin Wiki index. GitHub identified cicsdev/cics-genapp as its parent with the identical main SHA. I used its [Devin Wiki](https://app.devin.ai/wiki/cicsdev/cics-genapp) sections on architecture, installation, schema, customers, policy processing and errors, then traced the fork's menus, SQL, copybooks and jobs. Executable paths take precedence over summaries.

## Inventory and dependencies

Under base there are 31 COBOL programs, 13 copybooks, one BMS mapset, 29 JCL jobs, two REXX members, an installation shell script, two VSAM fixture files, an event binding and 39 workload text members. Architecture.md, Reference.md and Testing.md describe region setup, the transaction catalog and smoke checks. Documentation omits some update paths.

|Menu and map driver in base/src|Requests and business program|Data access and effect|
|---|---|---|
|SSC1 LGTESTC1|1 01ICUS LGICUS01, 2 01ACUS LGACUS01, 4 01UCUS LGUCUS01 after inquiry|LGICDB01 reads CUSTOMER. LGACDB01 allocates a key, writes customer and calls LGACDB02 for security and LGACVS01 for the mirror. LGUCDB01 updates by customer number with LGUCVS01. No customer delete.|
|SSP1 LGTESTP1 motor MOT, SSP2 LGTESTP2 endowment END, SSP3 LGTESTP3 house HOU|1 01I…, 2 01A…, 3 01D…, 4 inquire then 01U…|LGIPOL01 → LGIPDB01 joins header and detail by owner and policy. LGAPOL01 → LGAPDB01 creates header then detail and calls LGAPVS01. LGDPOL01 → LGDPDB01 deletes with LGDPVS01. LGUPOL01 → LGUPDB01 locks header and writes detail and common data with LGUPVS01.|
|SSP4 LGTESTP4 commercial COM|01ICOM pair, 02ICOM policy, 03ICOM customer, 05ICOM postcode in that priority. 01ACOM and 01DCOM|Same inquiry/add/delete chains. Customer and zip use scroll cursors. Offer all matches, with selection for inquiry. There is no commercial update branch.|
|Infrastructure|LGSE LGSETUP, LGST LGASTAT1, SSST LGWEBST5, LGSTSQ|Initialize counters and queues, count events, copy statistics and record errors. LGCF/LGPF provide VSAM lookups via LGICVS01/LGIPVS01 for simulation.|

SSMAP handles send/receive, clear, invalid selections and exit. CICS LINK passes DFHCOMMAREA between layers. One syncpoint covers Db2 and KSDS mutations, with rollback on failure. KSDSCUST uses a zero-padded ten-digit key. KSDSPOLY uses M/E/H/C + ten customer digits + ten policy digits. The Db2 identities in cntl/db2cre.jcl start at 1000001 independently. The optional named counter replaces customer allocation. GENACNTL tracks the range for simulation, GENAERRS captures diagnostics. The event binding drives application counts.

Installation and batch dependencies are operational. bin and exec (CUST1/MAC1) customize jobs. ADEF121 provisions data sets from data/ksdscust.txt and ksdspoly.txt. ASMMAP, COBOL, linkparm, DB2CRE, DB2BIND and DB2DEL handle assembly, compile/link, tables and packages or teardown. CDEF121–125 configure region resources, topology, workload management, services and simulation. CPSMDE2, DEFDREP, DEFWREP and SAMP* cover CICSPlex, repositories and shared servers. WSA* generates service bindings for add, inquiry, update and VSAM lookup. ITPSTL, ITPENTR and ITPLL translate and run wsim scripts and format logs. The SSC/SSP scripts exercise menu actions with generated contact, vehicle and property data. These jobs expose no extra customer-facing batch operation.

## Contract and integrity

lgcmarea.cpy defines 32500 bytes with X(6) request, 9(2) result, 9(10) customer and 32482 bytes redefined by operation. lgpolicy, pollook and polloo2 describe policy and lookup data. soaic01, soaip{b,e,h,m}1 and soav{c,p}i/o copybooks describe service records. Map to JSON strings for fixed-width values, preserve leading zero input on keys by numeric lookup, trim padding and validate before writes. Dates use YYYY-MM-DD. The following numbers are maximum characters for text and digits for unsigned integers.

|Record|Fields|
|---|---|
|Customer|First name 10, last name 20, birth date 10, house name 20, number 4, postcode 8, home/mobile 20 each, email 100. Policy count 3 is derived.|
|Policy|Number 10, owner FK, type 1, issue/expiry 10, lastChanged 26, broker ID 10, reference 10, payment 6. Menus default broker and payment. Commission stays internal.|
|M|Make/model 15 each, value 6, registration 7, colour 8, cc 4, manufacture date, premium/accidents 6 each.|
|E|With profits, equities and managed fund Y/N, fund 10, term 2, sum assured 6, life assured 31. Padding serves workload sizing.|
|H|Property type 15, bedrooms 3, value 8, house name 20, number 4, postcode 8.|
|C|Request timestamp, start/renewal dates, address 255, zip 8, latitude/longitude 11 each, customer and property type 255 each. Fire/crime/flood/weather each have peril 4 and premium 8. Status 4, rejection reason 255.|

CUSTOMER_SECURE (customer FK, pass, state, changes) and CLAIM (policy FK, date, paid, value, cause, observations) have schema support. The five menus offer neither authentication nor claim transactions. Keep credentials out of sample data. The policy header owns one product detail with cascading deletion. New records require an existing customer. Compare lastChanged under the same transaction as the M/E/H update, advance it on success and retain the original on conflict. Customer update uses its ID. LGDPDB01 comments specify idempotence for SQLCODE 100, though code handles nonzero as error. Adopt the documented outcome with owner/type protection. Require valid dates, names and product identifiers for new data. Normalize postcodes to uppercase and enforce copybook bounds. These are explicit modern input decisions.

Use HTTP success with RC 00, missing row or empty search 404/01, stale write 409/02, missing parent 422/70, persistence failure 500/90, malformed/oversize 400/98 and unsupported operation 400/99. Cursor errors 88/89 become persistence failures. Return safe messages and log technical failures. Replace raw commarea, BMS and SOAP transport with REST, retaining the business result codes.

Seed from DB2CRE inserts. Customer IDs 1–10 and policy/owner pairs M 1/2 2/10 3/5, E 4/8 5/3, H 6/4 8/9, C 9/5 10/1. Policy 7/6 has C header but FARM house detail. Reference.md lists house and LGIPDB01 joins on detail alone. Preserve the header and conflicting detail, flag the anomaly and exclude it from ordinary typed matches until reconciled. Commercial inquiry uses commercial start/renewal dates even where historical renewal precedes start. Preserve historical rows as supplied.

## Modernization decisions and risks

React routes represent the five transactions and shared error states. Spring Boot handles validation, key generation, owner checks and conflict handling. For this sample, keep related records and both sequences in one atomically replaced snapshot, using a local file for development and Cloud Storage generation preconditions for Cloud Run. This replaces dual writes and avoids splitting header/detail across commits. Work scales with snapshot size and writes contend. Use transactional indexed tables for high volume. Limit deployment to sample data, since the terminal menus assume trusted operators. CICS recovery, VSAM mirrors, queues, counters, service bindings and WSIM are infrastructure dependencies, outside the web transaction surface.

## Frozen browser acceptance catalog

The following 20 scenarios are the sole source of the post-deployment suite. Use isolated generated rows for mutations. Use customer 2 as a valid parent and 999999 as an unallocated ID. For new policies use 2026-01-01 to 2027-01-01, with product details from the relevant known row below. Re-read to verify persisted changes.

|ID|Action and expected outcome|
|---|---|
|A01|Inquire customer 0000000001. Read Andrew Pandy, 1950-07-11 and PI101OO.|
|A02|Inquire customer 999999. Return 01 and clear any prior details.|
|A03|Add Ada Lane, 1980-03-14, ab12cd. Allocate ID ≥1000001 and read back AB12CD.|
|A04|Update the mobile of a newly added Ada Lane to 07700123456. Re-inquire and verify.|
|A05|Add an 11-character first name. Reject with 98.|
|A06|Inquire motor 1 for customer 2. Read FORD KA, LL60LOO, premium 450.|
|A07|Inquire motor 1 for owner 1. Return 01.|
|A08|Add motor cover for 999999. Return 70 with no policy.|
|A09|Create motor for 2. Allocate policy ≥1000001, read it, delete and verify 01.|
|A10|Update a new motor premium to 520. Read back 520 and a changed timestamp.|
|A11|Read the same new motor twice. Save 520 then submit stale 530. Return 02 and keep 520.|
|A12|Inquire endowment 4 for 8. Read LIONTMR, term 5, sum 12500 and J. MORRIS.|
|A13|Create endowment for 2, update term to 9, verify and delete it.|
|A14|Inquire house 6 for 4. Read HOUSE, 5 bedrooms, 1500000 and SO211UP.|
|A15|Create house for 2, update postcode to sw11aa, read SW11AA and delete.|
|A16|Inquire commercial 9 for 5. Read TURF MOOR, BB104BX and STADIUM. Update is unavailable.|
|A17|Search commercial by policy 10, owner 1 and zip SO212JN separately. Each returns 10 at HURSLEY PARK.|
|A18|Search commercial by unmatched zip ZZ00ZZ. Show 01 and no result rows.|
|A19|Create commercial cover for 2, verify by policy search, delete and verify 01.|
|A20|Verify 7/6 has no ordinary house match and that the C header with orphan house detail is identified.|

Additional fixture fields for creation mirror DB2CRE. Motor value 8500, ORANGE, 1000 cc, 1999-07-19, zero accidents. Endowment flags Y/Y/N. House number 5. Commercial coordinates 53.78847 and -2.230325, Burnley Football Club, peril/premium pairs 1/44000, 2/25000, 3/15000, 4/6000, status 1 and reason ACTIVE.
