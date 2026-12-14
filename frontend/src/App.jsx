
import { useEffect, useState } from 'react';

function TabelArtis({ data }) {
  return (
    <div className="kartu tabel-wrap">
      <table>
        <thead>
          <tr>
            <th>No.</th>
            <th>Nama Artis</th>
            <th>Genre</th>
          </tr>
        </thead>

        <tbody>
          {data.map((artis, index) => (
            <tr key={artis._id}>
              <td>{index + 1}</td>
              <td><b>{artis.namaArtis}</b></td>
              <td>{artis.genre || "-"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Artis() {
  const [artis, setArtis] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch('/api/artists')
      .then(async (res) => {
        const text = await res.text();

        console.log('HTTP Status:', res.status);
        console.log('Response:', text);

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}: ${text}`);
        }

        if (!text.trim()) {
          throw new Error('Backend mengirim respons kosong');
        }

        try {
          return JSON.parse(text);
        } catch {
          throw new Error(
            'Respons backend bukan JSON yang valid: ' + text
          );
        }
      })
      .then((data) => {
        setArtis(
          Array.isArray(data) ? data : data.data || []
        );
      })
      .catch((err) => {
        console.error('Fetch error:', err);
        setError(err.message);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  return (
    <main className="konten">
      <h1>Ruang Musik</h1>

      {loading && (
        <p className="redup">Memuat data artis...</p>
      )}

      {error && (
        <div className="error">{error}</div>
      )}

      {!loading && !error && (
        artis.length > 0 ? (
          <TabelArtis data={artis} />
        ) : (
          <p className="kosong">Belum ada data artis.</p>
        )
      )}
    </main>
  );
}