-- The documents a tutor sends with an application. Only admins can open the files, and every opening is recorded.
-- They are kept apart from class_files, whose files can be published to families.
CREATE TABLE IF NOT EXISTS tutor_documents(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 application_id uuid NOT NULL REFERENCES tutor_applications,
 kind text NOT NULL CHECK(kind IN ('identity','degree','teaching','iban','video')),
 mime text NOT NULL CHECK(mime IN ('image/jpeg','image/png','application/pdf','video/mp4','video/webm')),
 label varchar(96) NOT NULL,
 size integer NOT NULL CHECK(size>0),
 payload bytea NOT NULL,
 state text NOT NULL DEFAULT 'submitted' CHECK(state IN ('submitted','verified','returned')),
 -- Why it was sent back: a code the tutor reads in their own language, and a note from the admin.
 reason text CHECK(reason IN ('blurry','expired','name','subject','audio','short','other')),
 note varchar(300),
 -- When the tutor agreed to the use of this file for the check.
 consent_at timestamptz NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 reviewed_by uuid REFERENCES accounts,
 reviewed_at timestamptz,
 -- A new upload replaces the file and gets a new id, so a decision on the old file cannot land on the new one.
 UNIQUE(application_id,kind),
 CHECK((state='returned')=(reason IS NOT NULL)),
 CHECK((state='submitted')=(reviewed_at IS NULL))
);
-- Who sent, opened and decided. It stays when a file is replaced.
CREATE TABLE IF NOT EXISTS tutor_document_log(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 application_id uuid NOT NULL REFERENCES tutor_applications,
 document_id uuid,
 kind text NOT NULL,
 account_id uuid NOT NULL REFERENCES accounts,
 event text NOT NULL CHECK(event IN ('uploaded','viewed','verified','returned','demo passed')),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS tutor_document_history ON tutor_document_log(application_id,id DESC);
