Sahil & Rushi | Local invitation manager

Extract the complete folder somewhere writable and private. Install Python 3.10 or newer if needed. No Python packages or npm installation required.

Windows: double-click Start-Windows.bat or run py -3 start.py in this folder.
Mac: open Terminal, type cd followed by a space, drag the extracted Invitations folder into Terminal and press Return. Run python3 start.py.
Open the printed local URL in a current Chrome or Edge browser. Keep the terminal open. Stop with Ctrl+C when finished.

Upgrading on Windows
Stop the old server with Ctrl+C. Extract the new ZIP separately. Before first launch, copy the entire old Data folder into the new Invitations folder, beside start.py. Keep the old folder as a backup.

1. Guest list
Three fictional guests are preloaded. Use Export CSV to get the current template. The older F1-F5 CSV has different columns. Save edits as UTF-8 CSV, keep Phone as text and use 91 followed by ten digits. Importing replaces the list after confirmation.
Columns in order: Name, Phone, Place, Saab, Sufi Night, Mandap Muhrat, Sangeet Sandhya, Jaan.
Saab is a whole number of people. Blank or zero excludes Saab everywhere. A positive number prints the headcount.
For the other four functions use None, સર્વો or સજોડે. Sarvo and Sajode also work. Place Gaam, Gam or ગામ overrides all four to સર્વો. Export includes the effective choices. No messages are sent.

Review names
Import opens Review names. The original Name stays intact. Offline spelling suggestions use common names and phonetic rules. Check spellings with particular care for surnames and initials. Edit the Gujarati field, then press Tab to save and mark it reviewed. Tick Reviewed to accept an unchanged suggestion. Clear a correction and press Tab to restore the suggestion. Use Preview to check a guest before generating the batch.
Export CSV includes two additional optional columns, GujaratiName and Reviewed (Yes or No). A supplied GujaratiName takes priority on import. Otherwise a matching phone and original name retain saved changes. Print fields marked Guest name use Noto Sans Gujarati and the Gujarati spelling. English filenames are retained for English inputs. The PDF stamp is an image.
 
2. Master PDFs
Replace each sample with your own PDF. Add PDF appends a new common document. Use the arrows to reorder the documents. Common copies the PDF unchanged. Guest name prints the guest's name. Invitation prints the selected wording or the Saab count. Include for controls whether the PDF is always included or linked to a function. Always is available for Common and Guest name. Choose the event when setting up a new Invitation.
Pick the page within each PDF, click its blank area to set the text center, then adjust coordinates and size. One stamp per file. All pages of each included document are retained. Split a document first if you want to apply different rules to separate pages. Use unlocked PDFs under 150 MB each.

3. Generate
Review previews before running a batch. Output_Invites contains dated folders of individual PDFs and Invitations.zip. Generation works offline. Send the PDFs manually. WhatsApp API and automated delivery tracking are not connected.
The Data folder holds templates and saved settings and guests in plain files. Back up the whole folder privately. Removing a template from the list leaves the old file on disk. Use one browser tab at a time. Do not share this folder with personal data inside.
