-- Comptes de test (à lancer UNE seule fois ; sinon les comptes sont dupliqués)
INSERT INTO accounts_profiles.accounts
  (id, first_name, last_name, locale, role, status, identity_synced_at, created_at)
VALUES
  (gen_random_uuid(), 'Hélène',    'Kamga',   'fr', 'DRIVER', 'ACTIVE',           now(), now() - interval '12 days'),
  (gen_random_uuid(), 'Élodie',    'Tchoua',  'fr', 'DRIVER', 'ACTIVE',           now(), now() - interval '11 days'),
  (gen_random_uuid(), 'Jean',      'Mbarga',  'fr', 'DRIVER', 'ACTIVE',           now(), now() - interval '10 days'),
  (gen_random_uuid(), 'Marie',     'Ngo',     'en', 'DRIVER', 'ACTIVE',           now(), now() - interval '9 days'),
  (gen_random_uuid(), 'Frédéric',  'Essomba', 'fr', 'DRIVER', 'ACTIVE',           now(), now() - interval '8 days'),
  (gen_random_uuid(), 'Aïcha',     'Nkodo',   'fr', 'DRIVER', 'ACTIVE',           now(), now() - interval '7 days'),
  (gen_random_uuid(), 'Paul',      'Fotso',   'fr', 'DRIVER', 'SUSPENDED',        now(), now() - interval '6 days'),
  (gen_random_uuid(), 'Nadège',    'Tagne',   'fr', 'ADMIN',  'ACTIVE',           now(), now() - interval '5 days'),
  (gen_random_uuid(), 'Serge',     'Kouam',   'fr', 'DRIVER', 'PENDING_DELETION', now(), now() - interval '4 days'),
  (gen_random_uuid(), 'Hervé',     'Ndongo',  'fr', 'DRIVER', 'ACTIVE',           now(), now() - interval '2 days'),
  (gen_random_uuid(), NULL,        NULL,      'fr', 'DRIVER', 'ACTIVE',           now(), now() - interval '1 day');

-- Un compte supprimé et anonymisé (n'apparaît pas dans la liste par défaut)
INSERT INTO accounts_profiles.accounts
  (id, first_name, last_name, locale, role, status, identity_synced_at, anonymized_at, created_at)
VALUES
  (gen_random_uuid(), 'Utilisateur', 'supprimé', 'fr', 'DRIVER', 'DELETED', now(), now(), now() - interval '30 days');