'use client';
import { useState } from 'react';
import { useToast } from '@/context/ToastContext';

export default function ImageUpload({ onImagesUploaded }) {
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();

  const handleFileChange = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    setUploading(true);
    const uploadedUrls = [];

    try {
      for (const file of files) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('upload_preset', process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET);

        const res = await fetch(
          `https://api.cloudinary.com/v1_1/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/upload`,
          { method: 'POST', body: formData }
        );

        const data = await res.json();
        
        if (data.secure_url) {
          uploadedUrls.push(data.secure_url); 
        } else {
          throw new Error('Failed to upload');
        }
      }

      toast.success('Images uploaded successfully! ✅');
      onImagesUploaded(uploadedUrls); 

    } catch (error) {
      console.error(error);
      toast.error('Error uploading images ❌');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div style={{ marginBottom: '1rem' }}>
      <label style={{ display: 'block', marginBottom: '0.5rem' }}>Product Images</label>
      <input
        type="file"
        accept="image/*"
        multiple 
        onChange={handleFileChange}
        disabled={uploading}
      />
      {uploading && <p style={{ color: '#c4622d', fontSize: '0.9rem', marginTop: '5px' }}>Uploading to Cloudinary... ⏳</p>}
    </div>
  );
}