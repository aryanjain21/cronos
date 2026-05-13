-- V3__Quartz_Boolean_Columns.sql
-- Align Quartz PostgreSQL schema with the official quartz-2.3.2 DDL.

ALTER TABLE qrtz_job_details
    ALTER COLUMN is_durable TYPE BOOLEAN USING is_durable::boolean,
    ALTER COLUMN is_nonconcurrent TYPE BOOLEAN USING is_nonconcurrent::boolean,
    ALTER COLUMN is_update_data TYPE BOOLEAN USING is_update_data::boolean,
    ALTER COLUMN requests_recovery TYPE BOOLEAN USING requests_recovery::boolean;

ALTER TABLE qrtz_simprop_triggers
    ALTER COLUMN bool_prop_1 TYPE BOOLEAN USING bool_prop_1::boolean,
    ALTER COLUMN bool_prop_2 TYPE BOOLEAN USING bool_prop_2::boolean;

ALTER TABLE qrtz_fired_triggers
    ALTER COLUMN is_nonconcurrent TYPE BOOLEAN USING is_nonconcurrent::boolean,
    ALTER COLUMN requests_recovery TYPE BOOLEAN USING requests_recovery::boolean;