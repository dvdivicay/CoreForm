# Recovery

Use Recovery → Create backup. The app snapshots the database with SQLite, checks integrity, schema, application ID and foreign keys, and verifies records and file counts. File names contain a UTC millisecond timestamp. The preview displays Manila time. Embedded attachments travel with the database. Snapshots are unencrypted. Keep the folder private.

Choose folder creates a CoreForm Backups subdirectory. The local recovery folder is %LOCALAPPDATA%\com.coreform.studio\backups. Pre-import and pre-restore recovery snapshots always use the local folder. Use local recovery folder resets only the destination preference. Copy snapshots while leaving their names intact. Never copy an active database in place of a snapshot.

Settings controls whole-day automatic backup intervals. Zero disables them. Checks run shortly after startup and hourly while open. Only automatic snapshots are rotated. Select a dedicated folder. A configured retention count of zero retains one automatic snapshot.

To restore, select the directory containing the snapshot, verify the timestamp and contents and confirm replacement. Cancel to keep the current state. The native operation revalidates the source and creates a recovery snapshot before SQLite restoration. If a failure occurs, preserve both files and stop editing until the active records and integrity have been checked. Only schema 2 snapshots are accepted in this preview. External settings like theme and backup folder are separate. Test recovery on an isolated Windows profile before deployment.