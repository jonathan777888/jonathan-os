# Synapse Cloud - development only

This branch adds a separate private audio namespace and an opt-in browser adapter.
It does not change the existing database, Work audio bucket, or production deployment.
Run the test workflow on this branch. Before activating the schema, use a separate
Supabase test project and two distinct authenticated test users; confirm own-account
read/insert and cross-account denial, duplicate revisions, file integrity, offline
reconnect, account switching, and IndexedDB quota failure. The SQL setup file is
not yet an applied migration. Do not run it against production before validation.

After testing, connect the production publishing branch deliberately, preserving
the existing publishing workflow and its checks. Start on the device with existing
audio, verify the existing Cloud account and initial general sync, enable Synapse
Cloud and copy legacy local profiles if necessary. Enable on the second device.
Conflicts retain both versions and require review; no automatic winner or deletion.
The existing general Cloud still prompts for remote snapshot conflicts and is not
changed here. The legacy Work track remains separately supported. Audio archive
retention/quota, conflict resolution UI, and actual two-device tests remain release
gates. Do not clear browser storage or publish personal JSON files to GitHub.
