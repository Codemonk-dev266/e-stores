import cloudinary from "../config/cloudinary.js";

export const uploadBuffer = (buffer, folder) =>
  new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream({ folder: `nnewi-parts/${folder}` }, (err, r) =>
        err
          ? reject(err)
          : resolve({ url: r.secure_url, publicId: r.public_id }),
      )
      .end(buffer);
  });

export const deleteImage = (publicId) =>
  publicId ? cloudinary.uploader.destroy(publicId) : null;
