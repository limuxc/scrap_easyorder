const express = require('express');
const path = require('path');
const { exportFeed } = require('./lib/exporter');
const fs = require('fs');

const app = express();
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.post('/download', async (req, res) => {
  const { url } = req.body;
  if (!url) return res.status(400).send('Missing url');

  try {
    // export to a temp file then stream
    const tmp = path.join(__dirname, `products-${Date.now()}.xlsx`);
    await exportFeed(url, tmp);
    res.download(tmp, 'products.xlsx', (err) => {
      try { fs.unlinkSync(tmp); } catch (e) {}
      if (err) console.error('Download error', err);
    });
  } catch (err) {
    console.error(err);
    res.status(500).send(String(err.message || err));
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Server listening on http://localhost:${port}`));
