CREATE TABLE records(
body TEXT NOT NULL CHECK(json_valid(body)),
id TEXT AS (json_extract(body,'$.id')) STORED UNIQUE NOT NULL CHECK(length(trim(id))>0),
kind TEXT AS (json_extract(body,'$.kind')) STORED NOT NULL,
amount INTEGER AS (json_extract(body,'$.amount')) STORED CHECK(amount IS NULL OR amount>=0),
weight INTEGER AS (json_extract(body,'$.weight')) STORED,
customer TEXT AS (nullif(json_extract(body,'$.customer'),'')) STORED REFERENCES records(id),
product TEXT AS (nullif(json_extract(body,'$.product'),'')) STORED REFERENCES records(id),
sale TEXT AS (nullif(json_extract(body,'$.sale'),'')) STORED REFERENCES records(id),
quote TEXT AS (nullif(json_extract(body,'$.quote'),'')) STORED REFERENCES records(id),
printer TEXT AS (nullif(json_extract(body,'$.printer'),'')) STORED REFERENCES records(id),
job TEXT AS (nullif(json_extract(body,'$.job'),'')) STORED REFERENCES records(id),
spool TEXT AS (nullif(json_extract(body,'$.spool'),'')) STORED REFERENCES records(id),
account TEXT AS (nullif(json_extract(body,'$.account'),'')) STORED REFERENCES records(id),
expense TEXT AS (nullif(json_extract(body,'$.expense'),'')) STORED REFERENCES records(id),
CHECK(kind NOT IN ('Orders','Quotes') OR customer IS NOT NULL),
CHECK(kind!='Payments' OR (sale IS NOT NULL AND amount IS NOT NULL AND amount>0)),
CHECK(kind!='Lines' OR ((sale IS NULL)<>(quote IS NULL) AND coalesce(json_extract(body,'$.quantity'),0)>0 AND amount IS NOT NULL)),
CHECK(kind!='Jobs' OR printer IS NOT NULL),
CHECK(kind!='Installments' OR account IS NOT NULL),
CHECK(kind!='Usage' OR (job IS NOT NULL AND spool IS NOT NULL)),
CHECK(kind!='Adjustments' OR (spool IS NOT NULL AND weight IS NOT NULL AND weight<>0)),
CHECK(kind NOT IN ('Usage','Spools') OR (weight IS NOT NULL AND weight>0))
) STRICT;
CREATE INDEX modules ON records(kind);
CREATE INDEX movements ON records(spool);
CREATE INDEX sales ON records(sale);
CREATE UNIQUE INDEX converted ON records(quote) WHERE kind='Orders';
CREATE UNIQUE INDEX contacts ON records(lower(trim(json_extract(body,'$.name')))) WHERE kind='Customers';
CREATE TABLE audit(id TEXT, body TEXT, recorded TEXT DEFAULT CURRENT_TIMESTAMP) STRICT;
CREATE TRIGGER log_INSERT AFTER INSERT ON records BEGIN
SELECT RAISE(ABORT,'Invalid link') WHERE NEW.customer IS NOT NULL AND NOT EXISTS(SELECT 1 FROM records WHERE id=NEW.customer AND kind='Customers');
SELECT RAISE(ABORT,'Invalid link') WHERE NEW.product IS NOT NULL AND NOT EXISTS(SELECT 1 FROM records WHERE id=NEW.product AND kind='Products');
SELECT RAISE(ABORT,'Invalid link') WHERE NEW.sale IS NOT NULL AND NOT EXISTS(SELECT 1 FROM records WHERE id=NEW.sale AND kind='Orders');
SELECT RAISE(ABORT,'Invalid link') WHERE NEW.quote IS NOT NULL AND NOT EXISTS(SELECT 1 FROM records WHERE id=NEW.quote AND kind='Quotes');
SELECT RAISE(ABORT,'Invalid link') WHERE NEW.printer IS NOT NULL AND NOT EXISTS(SELECT 1 FROM records WHERE id=NEW.printer AND kind='Printers');
SELECT RAISE(ABORT,'Invalid link') WHERE NEW.job IS NOT NULL AND NOT EXISTS(SELECT 1 FROM records WHERE id=NEW.job AND kind='Jobs');
SELECT RAISE(ABORT,'Invalid link') WHERE NEW.spool IS NOT NULL AND NOT EXISTS(SELECT 1 FROM records WHERE id=NEW.spool AND kind='Spools');
SELECT RAISE(ABORT,'Invalid link') WHERE NEW.account IS NOT NULL AND NOT EXISTS(SELECT 1 FROM records WHERE id=NEW.account AND kind='Financing');
SELECT RAISE(ABORT,'Invalid link') WHERE NEW.expense IS NOT NULL AND NOT EXISTS(SELECT 1 FROM records WHERE id=NEW.expense AND kind='Expenses');
INSERT INTO audit(id,body) VALUES(NEW.id,NEW.body);
END;
CREATE TRIGGER log_UPDATE AFTER UPDATE ON records BEGIN
SELECT RAISE(ABORT,'Invalid link') WHERE NEW.customer IS NOT NULL AND NOT EXISTS(SELECT 1 FROM records WHERE id=NEW.customer AND kind='Customers');
SELECT RAISE(ABORT,'Invalid link') WHERE NEW.product IS NOT NULL AND NOT EXISTS(SELECT 1 FROM records WHERE id=NEW.product AND kind='Products');
SELECT RAISE(ABORT,'Invalid link') WHERE NEW.sale IS NOT NULL AND NOT EXISTS(SELECT 1 FROM records WHERE id=NEW.sale AND kind='Orders');
SELECT RAISE(ABORT,'Invalid link') WHERE NEW.quote IS NOT NULL AND NOT EXISTS(SELECT 1 FROM records WHERE id=NEW.quote AND kind='Quotes');
SELECT RAISE(ABORT,'Invalid link') WHERE NEW.printer IS NOT NULL AND NOT EXISTS(SELECT 1 FROM records WHERE id=NEW.printer AND kind='Printers');
SELECT RAISE(ABORT,'Invalid link') WHERE NEW.job IS NOT NULL AND NOT EXISTS(SELECT 1 FROM records WHERE id=NEW.job AND kind='Jobs');
SELECT RAISE(ABORT,'Invalid link') WHERE NEW.spool IS NOT NULL AND NOT EXISTS(SELECT 1 FROM records WHERE id=NEW.spool AND kind='Spools');
SELECT RAISE(ABORT,'Invalid link') WHERE NEW.account IS NOT NULL AND NOT EXISTS(SELECT 1 FROM records WHERE id=NEW.account AND kind='Financing');
SELECT RAISE(ABORT,'Invalid link') WHERE NEW.expense IS NOT NULL AND NOT EXISTS(SELECT 1 FROM records WHERE id=NEW.expense AND kind='Expenses');
INSERT INTO audit(id,body) VALUES(NEW.id,NEW.body);
END;
PRAGMA application_id=1128678214;
PRAGMA user_version=1;
