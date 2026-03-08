import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';
import { emailQueue } from '../queue/email.queue.js';
import fs from "fs";
import path from "path";

async function saveAttachments(attachments, uid) {
    const dir = `./attachments/${uid}`;

    await fs.promises.mkdir(dir, { recursive: true });

    let files = [];
    let index = 1;

    for (let att of attachments) {

        let ext = '';
        let baseName = 'file';

        if (att.filename) {
            ext = path.extname(att.filename); // .pdf .png ...
            baseName = path.basename(att.filename, ext); // tên file không có ext
        }

        // tránh ký tự lỗi trong filename
        baseName = baseName.replace(/[<>:"/\\|?*]+/g, '');

        // filename mới: tenfile-1.pdf
        let filename = `${baseName}-${index}${ext}`;

        let filePath = path.join(dir, filename);

        await fs.promises.writeFile(filePath, att.content);

        console.log("Saved attachment:", filePath);

        files.push(filePath);

        index++;
    }

    return files;
}
const emailList = [
    'datthachban12@gmail.com',
    'datthachban12345@gmail.com'
];

let lastUid = 0;

async function start() {

    const client = new ImapFlow({
        host: 'imap.gmail.com',
        port: 993,
        secure: true,
        auth: {
            user: 'Tên gmail',
            pass: 'mật khẩu gmail'
        }
    });

    await client.connect();
    
    let mailbox = await client.mailboxOpen('INBOX');
    lastUid = mailbox.uidNext - 1;

client.on("error", err => {
    console.error("IMAP Error:", err);
});

let processing = false;
client.on('exists', async () => {
    if (processing) return;
    processing = true;
    try {

        let unseenUids = await client.search({
            uid: `${lastUid + 1}:*`
            
        },{ uid: true });
        console.log("Unseen UIDs:", lastUid);
        if (!unseenUids.length) return;

        let messages = await client.fetchAll(unseenUids, {
            envelope: true,
            source: true,
            flags:true
        }, { uid: true });

        for (let msg of messages) {

            const from = msg.envelope?.from?.[0]?.address || '';
            
            lastUid = msg.uid;
            if (!emailList.includes(from)) continue;
            
            const parsed = await simpleParser(msg.source);
            let attachmentFiles = [];
            if (parsed.attachments && parsed.attachments.length > 0) {
                attachmentFiles = await saveAttachments(parsed.attachments, msg.uid);
            }
            const newMail = {
                subject: parsed.subject || msg.envelope?.subject || '',
                from: from,
                text: parsed.text || '',
                to: parsed.to?.value[0]?.address || '',
                seen: false,
                time: parsed.date || new Date(),
                messageId: parsed.messageId || '',
                inReplyTo: parsed.inReplyTo || '',
                attachments: attachmentFiles
            };

            try {
                console.log("Queueing email:", newMail.text);

                await emailQueue.add('saveEmail', newMail);

                await client.messageFlagsAdd(msg.uid, ['\\Seen']);

            } catch (err) {

                console.error("Queue failed:", err);

            }
        }

    } catch (err) {

        console.error("Fetch error:", err);

    }
    processing = false;
});

}

start().catch(console.error);

