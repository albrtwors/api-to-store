import express from 'express';
import multer from 'multer';
import cors from 'cors';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const app = express();
app.use(cors());

// Multer (memoria, no disco)
const upload = multer({ storage: multer.memoryStorage() });

// Supabase client
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY // IMPORTANTE (no anon)
);

// Endpoint
app.post('/upload-pfp', upload.single('pfp'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        const file = req.file;

        // Nombre único
        const filename = `${Date.now()}-${file.originalname}`;
        const path = `pfps/${filename}`;

        // Subir a Supabase
        const { data, error } = await supabase.storage
            .from('pfps') // 👈 bucket
            .upload(path, file.buffer, {
                contentType: file.mimetype,
                upsert: false,
            });

        if (error) {
            return res.status(500).json({ error: error.message });
        }

        // Obtener URL pública
        const { data: publicUrlData } = supabase
            .storage
            .from('pfps')
            .getPublicUrl(path);

        return res.json({
            success: true,
            url: publicUrlData.publicUrl
        });

    } catch (err) {
        return res.status(500).json({ error: err.message });
    }
});

// Server
app.listen(3000, () => {
    console.log('API running on http://localhost:3000');
});