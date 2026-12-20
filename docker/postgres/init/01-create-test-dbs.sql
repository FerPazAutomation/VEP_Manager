-- Solo corre en el primer arranque de un volumen vacío.
-- En volúmenes ya creados, `pnpm db:ensure-test` crea las bases si faltan.
CREATE DATABASE vep_manager_test;
CREATE DATABASE vep_manager_e2e;
