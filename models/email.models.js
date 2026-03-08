import db from '../config/db.js';
export async function saveEmailToDB(data) {
    const time = new Date(data.time).toISOString().slice(0, 19).replace('T', ' ');

    // Phải wrap thủ công vì mysql không trả về Promise
    const query = (sql, params) => {
        return new Promise((resolve, reject) => {
            db.query(sql, params, (error, results) => {
                if (error) return reject(error);
                resolve(results);
            });
        });
    };

    try {

        const result = await query(
            `INSERT INTO email_reply (name_from, name_to, subject, text, seen, time, messageId, inReplyTo) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [data.from, data.to, data.subject, data.text, data.seen, time, data.messageId, data.inReplyTo]
        );

        const emailId = result.insertId;

        if (data.attachments && data.attachments.length > 0) {
            for (let file of data.attachments) {
                await query(
                    `INSERT INTO email_attachments (email_id, file_path) VALUES (?, ?)`,
                    [emailId, file]
                );
            }
        }
    } catch (err) {
        console.error("Database Error:", err);
    }
}