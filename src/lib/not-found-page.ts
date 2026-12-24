/** Halaman 404 mandiri tanpa JavaScript, supaya alamat ngawur dari bot nyaris tanpa biaya CPU. */
export const NOT_FOUND_PAGE = `<!doctype html>
<html lang="id">
  <head>
    <meta charset="utf-8" />
    <title>Halaman tidak ditemukan — Pendidikan Informatika UNISVET</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex" />
    <link rel="icon" href="/favicon.png" type="image/png" />
    <style>
      body { font: 16px/1.6 system-ui, -apple-system, sans-serif; background: #2a0000; color: #f5f1ea; display: grid; place-items: center; min-height: 100vh; margin: 0; padding: 1.5rem; box-sizing: border-box; text-align: center; }
      h1 { font-size: 4.5rem; line-height: 1; margin: 0; color: #e8b84b; }
      h2 { font-size: 1.25rem; margin: 1rem 0 0.5rem; }
      p { margin: 0 0 1.5rem; opacity: 0.75; }
      a { display: inline-block; padding: 0.6rem 1.4rem; border-radius: 999px; background: #e8b84b; color: #2a0000; font-weight: 600; text-decoration: none; }
    </style>
  </head>
  <body>
    <main>
      <h1>404</h1>
      <h2>Halaman tidak ditemukan</h2>
      <p>Alamat yang Anda buka tidak ada atau sudah dipindahkan.</p>
      <a href="/">Kembali ke Beranda</a>
    </main>
  </body>
</html>`;
