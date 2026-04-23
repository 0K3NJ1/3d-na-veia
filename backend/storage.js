/**
 * Supabase Storage module for 3D model file uploads.
 * Replaces local disk storage (multer) for production persistence.
 */
const { createClient } = require('@supabase/supabase-js');

const BUCKET_NAME = '3d-models';

let supabase = null;

function getStorageClient() {
  if (supabase) return supabase;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    console.warn('⚠️ SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY não configurados. Upload de modelos 3D ficará indisponível.');
    return null;
  }

  supabase = createClient(url, key);
  return supabase;
}

/**
 * Inicializa o bucket de storage (cria se não existir).
 */
async function initStorage() {
  const client = getStorageClient();
  if (!client) return;

  try {
    const { data: buckets } = await client.storage.listBuckets();
    const exists = buckets?.some(b => b.name === BUCKET_NAME);

    if (!exists) {
      const { error } = await client.storage.createBucket(BUCKET_NAME, {
        public: true,
        fileSizeLimit: 50 * 1024 * 1024, // 50MB
        allowedMimeTypes: [
          'application/sla',
          'application/vnd.ms-pki.stl',
          'model/stl',
          'model/obj',
          'application/octet-stream',
        ],
      });
      if (error) {
        console.error('Erro ao criar bucket:', error.message);
      } else {
        console.log(`✅ Bucket "${BUCKET_NAME}" criado com sucesso.`);
      }
    } else {
      console.log(`✅ Bucket "${BUCKET_NAME}" já existe.`);
    }
  } catch (err) {
    console.error('Erro ao inicializar storage:', err.message);
  }
}

/**
 * Faz upload de um buffer para o Supabase Storage.
 * @param {Buffer} fileBuffer - O conteúdo do arquivo
 * @param {string} originalName - Nome original do arquivo
 * @returns {Promise<string>} URL pública do arquivo
 */
async function uploadFile(fileBuffer, originalName) {
  const client = getStorageClient();
  if (!client) {
    throw new Error('Supabase Storage não configurado. Defina SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY.');
  }

  const ext = originalName.split('.').pop().toLowerCase();
  const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}.${ext}`;
  const filePath = `models/${uniqueName}`;

  const { error } = await client.storage
    .from(BUCKET_NAME)
    .upload(filePath, fileBuffer, {
      contentType: 'application/octet-stream',
      upsert: false,
    });

  if (error) {
    throw new Error(`Erro no upload: ${error.message}`);
  }

  const { data: publicUrlData } = client.storage
    .from(BUCKET_NAME)
    .getPublicUrl(filePath);

  return publicUrlData.publicUrl;
}

/**
 * Remove um arquivo do Supabase Storage.
 * @param {string} publicUrl - A URL pública do arquivo a remover
 */
async function deleteFile(publicUrl) {
  const client = getStorageClient();
  if (!client || !publicUrl) return;

  try {
    // Extrai o path do arquivo a partir da URL pública
    const url = new URL(publicUrl);
    const pathMatch = url.pathname.match(/\/storage\/v1\/object\/public\/[^/]+\/(.+)/);
    if (!pathMatch) return;

    const filePath = decodeURIComponent(pathMatch[1]);
    await client.storage.from(BUCKET_NAME).remove([filePath]);
  } catch (err) {
    console.error('Erro ao deletar arquivo do storage:', err.message);
  }
}

module.exports = { initStorage, uploadFile, deleteFile };
