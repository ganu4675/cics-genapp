# Functional cases · v1

Source [technical analysis v1](analysis-v1.md), SHA-256 b6e696cbd05601107e8c331f5239a7231b10e928d781e0dd839e4619ab659b5a. The [Insurance design](https://www.figma.com/design/zg6a2btSlDgL7eENiEv08A/Insurance?node-id=0-1) contains the complete screen set. Frame 01 maps to health and navigation, 02 to F02–14 and F50, 03–05 to F15–38, 06 to F39–46, and 07 to return codes, concurrent writes, search and the policy 7 exception. F47–49 exercise the shared API contract. The commercial fire peril for 9 follows DB2CRE (1), where the mockup displays 3.

Run against a clean local API with the DB2CRE sample. Each write case creates its own data. Use the corresponding product fixture from the analysis, varying only the indicated field. Count each case once, including setup failures. The gate requires at least 45 of 50 and zero exclusions. These cases use the HTTP boundary. Browser scenarios use the separate frozen catalog.

|ID|Operation|Expected|
|---|---|---|
|F01|Health check|UP|
|F02|Read padded customer 1|Andrew Pandy|
|F03|Unknown customer 999999|404/01|
|F04|Add customer with lowercase postcode then read|ID ≥1000001, uppercase|
|F05|Update customer mobile|New mobile persisted|
|F06|Update missing customer|404/01|
|F07|First name 11|400/98|
|F08|Last name 21|400/98|
|F09|Impossible DOB|400/98|
|F10|House number 5 characters|400/98|
|F11|Email 101 characters|400/98|
|F12|Empty customer request|400/98|
|F13|Customer at name limits|201/00|
|F14|Customer mobile 21 characters|400/98|
|F15|Motor 1 owner 2|FORD KA, 450|
|F16|Motor 1 wrong owner|404/01|
|F17|Motor 1 wrong product|404/01|
|F18|Add motor and read|New ID, details retained|
|F19|Update motor premium|New version and premium|
|F20|Two writers on motor|One success, one 409/02|
|F21|Delete motor twice and read|Both 00, read 404/01|
|F22|Missing parent on add|422/70|
|F23|Motor registration 8 characters|400/98|
|F24|Motor negative premium|400/98|
|F25|Motor decimal value|400/98|
|F26|Invalid manufactured date|400/98|
|F27|Endowment 4 owner 8|LIONTMR and 12500|
|F28|Add endowment and read|Flags retained|
|F29|Update endowment|Term persisted|
|F30|Delete endowment|Subsequent 404/01|
|F31|Invalid equities|400/98|
|F32|Term 100|400/98|
|F33|House 6 owner 4|HOUSE and 5 bedrooms|
|F34|Add house|Uppercase postcode|
|F35|Update house|Value persisted|
|F36|Delete house with wrong owner|Original survives|
|F37|Bedrooms 1000|400/98|
|F38|Read house 7 owner 6|404/01 and anomaly visible|
|F39|Read commercial 9 owner 5|TURF MOOR, fire 1/44000|
|F40|Search by policy 10|HURSLEY PARK|
|F41|Search by customer 1|Includes 10|
|F42|Search by lowercase zip|Includes 10|
|F43|Empty matches|404/01|
|F44|Missing search key|400/98|
|F45|Add commercial then delete|Search sees insert then 404/01|
|F46|Commercial update|400/99|
|F47|Missing policy timestamp on update|400/98|
|F48|Unsupported type|400/99|
|F49|Malformed JSON|400/98|
|F50|Concurrent customer creates|Distinct readable IDs|
