\set ON_ERROR_STOP on
\getenv reader_password READER_PASSWORD
BEGIN;
SELECT 'CREATE ROLE homematch_reader LOGIN' WHERE NOT EXISTS
  (SELECT 1 FROM pg_roles WHERE rolname='homematch_reader') \gexec
ALTER ROLE homematch_reader PASSWORD :'reader_password' CONNECTION LIMIT 6;
ALTER ROLE homematch_reader SET default_transaction_read_only = on;
ALTER ROLE homematch_reader SET statement_timeout = '5s';
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
REVOKE TEMP ON DATABASE homematch FROM PUBLIC;
GRANT CONNECT ON DATABASE homematch TO homematch_reader;
GRANT USAGE ON SCHEMA public TO homematch_reader;
GRANT SELECT ON properties, listings, property_sources, property_images, market_coverage TO homematch_reader;
COMMIT;
