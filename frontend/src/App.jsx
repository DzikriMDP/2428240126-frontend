
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';

async function permintaanApi(endpoint, { method = 'GET', payload, token, apiKey } = {}) {
  const headers = {};
  if (payload !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  if (apiKey) headers['x-api-key'] = apiKey;

  const response = await fetch(endpoint, {
    method,
    headers,
    ...(payload !== undefined ? { body: JSON.stringify(payload) } : {}),
  });
  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(result.message || `Permintaan gagal (${response.status})`);
    error.status = response.status;
    throw error;
  }
  return result;
}

async function ambilData(endpoint, token) {
  const result = await permintaanApi(`/api/${endpoint}`, { token });
  return result.data || [];
}

function formatDurasi(detik) {
  if (!detik) return '-';
  const menit = Math.floor(detik / 60);
  const sisaDetik = detik % 60;
  return `${menit}:${String(sisaDetik).padStart(2, '0')}`;
}

function kelompokkanAlbum(albums, songs) {
  return albums.map((album) => {
    const lagu = songs.filter((item) =>
      String(item.albumId?._id || item.albumId) === String(album._id));
    const tahun = lagu
      .map((item) => Number(item.tahunRilis))
      .filter((year) => Number.isInteger(year));

    return {
      ...album,
      key: album._id,
      namaArtis: album.artisId?.namaArtis || 'Artis tidak diketahui',
      lagu,
      jumlahLagu: lagu.length,
      tahunAwal: tahun.length ? Math.min(...tahun) : null,
      tahunAkhir: tahun.length ? Math.max(...tahun) : null,
    };
  });
}

function perbaruiStateBersarang(setState, path, value) {
  const keys = path.split('.');
  setState((state) => {
    const updatedState = { ...state };
    let target = updatedState;
    let source = state;

    keys.slice(0, -1).forEach((key) => {
      target[key] = { ...source[key] };
      target = target[key];
      source = source[key];
    });
    target[keys.at(-1)] = value;
    return updatedState;
  });
}

function FormInput({ label, name, value, onChange, error, type = 'text', ...attributes }) {
  const errorId = `${name.replaceAll('.', '-')}-error`;
  return (
    <label className="form-field" htmlFor={name}>
      <span>{label}</span>
      <input
        id={name}
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        {...attributes}
      />
      {error && <span className="field-error" id={errorId}>{error}</span>}
    </label>
  );
}

async function kirimForm(endpoint, payload, apiKey, token, method = 'POST') {
  return permintaanApi(endpoint, { method, payload, apiKey, token });
}
function FormLogin({ onLogin, notice }) {
  const [data, setData] = useState({ username: '', password: '' });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ type: '', message: '' });
  const [submitting, setSubmitting] = useState(false);

  function ubahField(event) {
    setData((state) => ({ ...state, [event.target.name]: event.target.value }));
    setErrors((state) => ({ ...state, [event.target.name]: '' }));
    setStatus({ type: '', message: '' });
  }

  async function submit(event) {
    event.preventDefault();
    const nextErrors = {};
    const username = data.username.trim();

    if (username.length < 3) nextErrors.username = 'Username minimal 3 karakter.';
    if (data.password.length < 8) nextErrors.password = 'Password minimal 8 karakter.';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSubmitting(true);
    setStatus({ type: '', message: '' });
    try {
      const result = await kirimForm('/api/auth/login', { username, password: data.password });
      await onLogin(result.token);
      setData({ username: '', password: '' });
      setStatus({ type: 'success', message: 'Login berhasil.' });
    } catch (error) {
      setStatus({ type: 'error', message: error.message || 'Login gagal.' });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="form-panel" onSubmit={submit} noValidate>
      <div className="form-panel-heading">
        <p className="eyebrow">LOGIN</p>
        <h2>Masuk ke akun</h2>
      </div>
      <div className="form-grid">
        <FormInput label="Username" name="username" value={data.username} onChange={ubahField} error={errors.username} autoComplete="username" />
        <FormInput label="Password" name="password" type="password" value={data.password} onChange={ubahField} error={errors.password} autoComplete="current-password" />
      </div>
      {notice && <p className="form-feedback error" role="status">{notice}</p>}
      {status.message && <p className={`form-feedback ${status.type}`} role="status">{status.message}</p>}
      <button className="form-submit" type="submit" disabled={submitting}>{submitting ? 'Masuk...' : 'Login'}</button>
    </form>
  );
}

function FormRegister() {
  const [data, setData] = useState({ username: '', password: '', konfirmasiPassword: '' });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ type: '', message: '' });
  const [submitting, setSubmitting] = useState(false);

  function ubahField(event) {
    setData((state) => ({ ...state, [event.target.name]: event.target.value }));
    setErrors((state) => ({ ...state, [event.target.name]: '' }));
    setStatus({ type: '', message: '' });
  }

  async function submit(event) {
    event.preventDefault();
    const nextErrors = {};
    const username = data.username.trim();
    const passwordBytes = new TextEncoder().encode(data.password).length;

    if (username.length < 3) nextErrors.username = 'Username minimal 3 karakter.';
    if (data.password.length < 8) nextErrors.password = 'Password minimal 8 karakter.';
    else if (passwordBytes > 72) nextErrors.password = 'Password maksimal 72 byte.';
    if (data.konfirmasiPassword !== data.password) nextErrors.konfirmasiPassword = 'Konfirmasi password belum sama.';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSubmitting(true);
    setStatus({ type: '', message: '' });
    try {
      await kirimForm('/api/auth/register', { username, password: data.password });
      setData({ username: '', password: '', konfirmasiPassword: '' });
      setStatus({ type: 'success', message: 'Akun berhasil didaftarkan.' });
    } catch (error) {
      setStatus({ type: 'error', message: error.message || 'Pendaftaran gagal.' });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="form-panel" onSubmit={submit} noValidate>
      <div className="form-panel-heading">
        <p className="eyebrow">AKUN BARU</p>
        <h2>Daftar pengguna</h2>
        <p>Isi username dan password untuk membuat akun.</p>
      </div>
      <div className="form-grid">
        <FormInput label="Username" name="username" value={data.username} onChange={ubahField} error={errors.username} autoComplete="username" />
        <FormInput label="Password" name="password" type="password" value={data.password} onChange={ubahField} error={errors.password} autoComplete="new-password" />
        <FormInput label="Konfirmasi password" name="konfirmasiPassword" type="password" value={data.konfirmasiPassword} onChange={ubahField} error={errors.konfirmasiPassword} autoComplete="new-password" />
      </div>
      {status.message && <p className={`form-feedback ${status.type}`} role="status">{status.message}</p>}
      <button className="form-submit" type="submit" disabled={submitting}>{submitting ? 'Mendaftarkan...' : 'Daftar'}</button>
    </form>
  );
}

function AuthPage({ halaman, onNavigate, onLogin, notice }) {
  return (
    <div className="auth-screen">
      <header className="auth-header">
        <a className="brand auth-brand" href="#beranda" aria-label="Ruang Musik">
          <span className="brand-mark" aria-hidden="true">rm</span>
          <span>Ruang<span className="brand-light">musik</span></span>
        </a>
        <nav className="auth-nav" aria-label="Navigasi akun">
          <button className={halaman === 'login' ? 'auth-nav-link active' : 'auth-nav-link'} type="button" onClick={() => onNavigate('login')}>Login</button>
          <button className={halaman === 'register' ? 'auth-nav-link active' : 'auth-nav-link'} type="button" onClick={() => onNavigate('register')}>Register</button>
        </nav>
      </header>
      <main className="auth-main">
        <p className="eyebrow">RUANG MUSIK <span className="heading-period">/</span> AKUN</p>
        {halaman === 'login' ? <FormLogin onLogin={onLogin} notice={notice} /> : <FormRegister />}
      </main>
      <footer className="auth-footer">RUANG NADA <span>•</span> PERPUSTAKAAN MUSIK PRIBADI</footer>
    </div>
  );
}

function FormData({ artists, albums, token, initialItem, onSaved, onCancel, onUnauthorized }) {
  const sedangEdit = Boolean(initialItem);
  const jenisAwal = initialItem?.namaArtis ? 'artis' : 'lagu';
  const [jenis, setJenis] = useState(jenisAwal);
  const [song, setSong] = useState(() => initialItem && jenisAwal === 'lagu' ? {
    judul: initialItem.judul || '',
    artisId: initialItem.artisId?._id || initialItem.artisId || '',
    albumId: initialItem.albumId?._id || initialItem.albumId || '',
    tahunRilis: String(initialItem.tahunRilis || ''),
    durasiDetik: String(initialItem.durasiDetik || ''),
  } : { judul: '', artisId: '', albumId: '', tahunRilis: '', durasiDetik: '' });
  const [artist, setArtist] = useState(() => initialItem && jenisAwal === 'artis' ? {
    namaArtis: initialItem.namaArtis || '',
    genre: initialItem.genre || '',
    deskripsi: initialItem.deskripsi || '',
  } : { namaArtis: '', genre: '', deskripsi: '' });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ type: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const albumsForArtist = albums.filter((item) =>
    String(item.artisId?._id || item.artisId) === String(song.artisId));

  function ubahJenis(nilai) {
    if (sedangEdit) return;
    setJenis(nilai);
    setErrors({});
    setStatus({ type: '', message: '' });
  }

  function ubahSong(event) {
    const { name, value } = event.target;
    if (name === 'artisId') {
      setSong((state) => ({ ...state, artisId: value, albumId: '' }));
      setErrors((state) => ({ ...state, artisId: '', albumId: '' }));
    } else {
      perbaruiStateBersarang(setSong, name, value);
      setErrors((state) => ({ ...state, [name]: '' }));
    }
    setStatus({ type: '', message: '' });
  }

  function ubahArtist(event) {
    setArtist((state) => ({ ...state, [event.target.name]: event.target.value }));
    setErrors((state) => ({ ...state, [event.target.name]: '' }));
    setStatus({ type: '', message: '' });
  }

  async function submit(event) {
    event.preventDefault();
    const nextErrors = {};

    if (jenis === 'artis') {
      if (!artist.namaArtis.trim()) nextErrors.namaArtis = 'Nama artis wajib diisi.';
    } else {
      if (!song.judul.trim()) nextErrors.judul = 'Judul lagu wajib diisi.';
      if (!song.artisId) nextErrors.artisId = 'Pilih artis terlebih dahulu.';
      if (!song.albumId) nextErrors.albumId = 'Pilih album terlebih dahulu.';
      if (!Number.isInteger(Number(song.tahunRilis)) || Number(song.tahunRilis) < 1900) nextErrors.tahunRilis = 'Tahun rilis harus berupa angka minimal 1900.';
      if (!Number.isInteger(Number(song.durasiDetik)) || Number(song.durasiDetik) < 1) nextErrors.durasiDetik = 'Durasi harus berupa bilangan bulat minimal 1 detik.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSubmitting(true);
    setStatus({ type: '', message: '' });
    try {
      if (jenis === 'artis') {
        await permintaanApi(`/api/artists${sedangEdit ? `/${initialItem._id}` : ''}`, {
          method: sedangEdit ? 'PUT' : 'POST',
          token,
          payload: {
          namaArtis: artist.namaArtis.trim(),
          genre: artist.genre.trim(),
          deskripsi: artist.deskripsi.trim(),
          },
        });
        if (!sedangEdit) setArtist({ namaArtis: '', genre: '', deskripsi: '' });
        setStatus({ type: 'success', message: sedangEdit ? 'Data artis berhasil diperbarui.' : 'Data artis berhasil ditambahkan.' });
        onSaved('artis');
      } else {
        await permintaanApi(`/api/songs${sedangEdit ? `/${initialItem._id}` : ''}`, {
          method: sedangEdit ? 'PUT' : 'POST',
          token,
          payload: {
            judul: song.judul.trim(),
            artisId: song.artisId,
            albumId: song.albumId,
            tahunRilis: Number(song.tahunRilis),
            durasiDetik: Number(song.durasiDetik),
          },
        });
        if (!sedangEdit) setSong({ judul: '', artisId: '', albumId: '', tahunRilis: '', durasiDetik: '' });
        setStatus({ type: 'success', message: sedangEdit ? 'Data lagu berhasil diperbarui.' : 'Data lagu berhasil ditambahkan.' });
        onSaved('lagu');
      }
    } catch (error) {
      if (error.status === 401) {
        onUnauthorized();
        return;
      }
      setStatus({ type: 'error', message: error.message || 'Data gagal disimpan.' });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="form-panel" onSubmit={submit} noValidate>
      <div className="form-panel-heading">
        <p className="eyebrow">{sedangEdit ? 'PERBARUI KOLEKSI' : 'KOLEKSI MUSIK'}</p>
        <h2>{sedangEdit ? 'Edit data' : 'Tambah data'}</h2>
        <p>{sedangEdit ? 'Perubahan akan disimpan ke API.' : 'Validasi dilakukan sebelum data dikirim ke API.'}</p>
      </div>
      {!sedangEdit && (
        <div className="form-switch" role="group" aria-label="Jenis data">
          <button type="button" className={jenis === 'lagu' ? 'selected' : ''} onClick={() => ubahJenis('lagu')}>Lagu</button>
          <button type="button" className={jenis === 'artis' ? 'selected' : ''} onClick={() => ubahJenis('artis')}>Artis</button>
        </div>
      )}

      {jenis === 'artis' ? (
        <div className="form-grid">
          <FormInput label="Nama artis" name="namaArtis" value={artist.namaArtis} onChange={ubahArtist} error={errors.namaArtis} />
          <FormInput label="Genre" name="genre" value={artist.genre} onChange={ubahArtist} error={errors.genre} />
          <FormInput label="Deskripsi" name="deskripsi" value={artist.deskripsi} onChange={ubahArtist} error={errors.deskripsi} />
        </div>
      ) : (
        <div className="form-grid">
          <FormInput label="Judul lagu" name="judul" value={song.judul} onChange={ubahSong} error={errors.judul} />
          <label className="form-field" htmlFor="artisId">
            <span>Artis</span>
            <select id="artisId" name="artisId" value={song.artisId} onChange={ubahSong} aria-invalid={Boolean(errors.artisId)}>
              <option value="">Pilih artis</option>
              {artists.map((item) => <option key={item._id} value={item._id}>{item.namaArtis}</option>)}
            </select>
            {errors.artisId && <span className="field-error">{errors.artisId}</span>}
            {artists.length === 0 && <span className="field-hint">Tambahkan data artis terlebih dahulu.</span>}
          </label>
          <label className="form-field" htmlFor="albumId">
            <span>Album</span>
            <select id="albumId" name="albumId" value={song.albumId} onChange={ubahSong} disabled={!song.artisId || albumsForArtist.length === 0} aria-invalid={Boolean(errors.albumId)}>
              <option value="">{song.artisId ? 'Pilih album' : 'Pilih artis terlebih dahulu'}</option>
              {albumsForArtist.map((item) => <option key={item._id} value={item._id}>{item.namaAlbum}</option>)}
            </select>
            {errors.albumId && <span className="field-error">{errors.albumId}</span>}
            {song.artisId && albumsForArtist.length === 0 && <span className="field-hint">Belum ada album untuk artis ini.</span>}
          </label>
          <FormInput label="Tahun rilis" name="tahunRilis" type="number" min="1900" step="1" value={song.tahunRilis} onChange={ubahSong} error={errors.tahunRilis} />
          <FormInput label="Durasi (detik)" name="durasiDetik" type="number" min="1" step="1" value={song.durasiDetik} onChange={ubahSong} error={errors.durasiDetik} />
        </div>
      )}

      {status.message && <p className={`form-feedback ${status.type}`} role="status">{status.message}</p>}
      <div className="form-actions">
        {onCancel && <button className="form-cancel" type="button" onClick={onCancel}>Batal</button>}
        <button className="form-submit" type="submit" disabled={submitting}>{submitting ? 'Menyimpan...' : sedangEdit ? 'Simpan perubahan' : 'Simpan data'}</button>
      </div>
    </form>
  );
}

function TabelLagu({ data, onEdit, onDelete }) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Judul lagu</th>
            <th>Artis</th>
            <th>Album</th>
            <th>Tahun</th>
            <th>Durasi</th>
            {(onEdit || onDelete) && <th>Aksi</th>}
          </tr>
        </thead>
        <tbody>
          {data.map((lagu) => (
            <tr key={lagu._id}>
              <td className="primary-cell">{lagu.judul}</td>
              <td>{lagu.artisId?.namaArtis || '-'}</td>
              <td>{lagu.albumId?.namaAlbum || '-'}</td>
              <td>{lagu.tahunRilis || '-'}</td>
              <td>{formatDurasi(lagu.durasiDetik)}</td>
              {(onEdit || onDelete) && (
                <td className="row-actions">
                  {onEdit && <button className="icon-action" type="button" title="Edit lagu" aria-label={`Edit ${lagu.judul}`} onClick={() => onEdit(lagu)}>✎</button>}
                  {onDelete && <button className="icon-action danger" type="button" title="Hapus lagu" aria-label={`Hapus ${lagu.judul}`} onClick={() => onDelete(lagu)}>×</button>}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TabelArtis({ data, onEdit, onDelete }) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Nama artis</th>
            <th>Genre</th>
            <th>Deskripsi</th>
            {(onEdit || onDelete) && <th>Aksi</th>}
          </tr>
        </thead>
        <tbody>
          {data.map((artis) => (
            <tr key={artis._id}>
              <td className="primary-cell">{artis.namaArtis}</td>
              <td><span className="genre-tag">{artis.genre || 'Belum diatur'}</span></td>
              <td className="description-cell">{artis.deskripsi || '-'}</td>
              {(onEdit || onDelete) && (
                <td className="row-actions">
                  {onEdit && <button className="icon-action" type="button" title="Edit artis" aria-label={`Edit ${artis.namaArtis}`} onClick={() => onEdit(artis)}>✎</button>}
                  {onDelete && <button className="icon-action danger" type="button" title="Hapus artis" aria-label={`Hapus ${artis.namaArtis}`} onClick={() => onDelete(artis)}>×</button>}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DaftarAlbum({ data }) {
  return (
    <div className="album-grid">
      {data.map((album) => {
        const inisial = album.namaAlbum.split(/\s+/).slice(0, 2).map((kata) => kata[0]).join('').toUpperCase();
        const rentangTahun = album.tahunAwal === null
          ? 'Tahun tidak tersedia'
          : album.tahunAwal === album.tahunAkhir
            ? String(album.tahunAwal)
            : `${album.tahunAwal}–${album.tahunAkhir}`;

        return (
          <article className="album-item" key={album.key}>
            <div className="album-cover" aria-hidden="true"><span>{inisial || '♫'}</span></div>
            <div className="album-details">
              <p className="album-artist">{album.namaArtis}</p>
              <h3>{album.namaAlbum}</h3>
              <p className="album-meta">{album.jumlahLagu} lagu <span>•</span> {rentangTahun}</p>
              <ol className="album-tracklist">
                {album.lagu.map((item) => (
                  <li key={item._id}>
                    <span>{item.judul}</span>
                    <span>{formatDurasi(item.durasiDetik)}</span>
                  </li>
                ))}
              </ol>
            </div>
          </article>
        );
      })}
    </div>
  );
}

export default function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const [lagu, setLagu] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [artis, setArtis] = useState([]);
  const [halamanState, setHalamanState] = useState('lagu');
  const [token, setToken] = useState(() => sessionStorage.getItem('ruangMusikToken') || '');
  const [user, setUser] = useState(null);
  const [authNotice, setAuthNotice] = useState('');
  const [authLoading, setAuthLoading] = useState(() => Boolean(sessionStorage.getItem('ruangMusikToken')));
  const [pendingPage, setPendingPage] = useState('lagu');
  const [editItem, setEditItem] = useState(null);
  const [pencarian, setPencarian] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [aksiStatus, setAksiStatus] = useState({ type: '', message: '' });
  const [refreshKey, setRefreshKey] = useState(0);
  const halaman = !token && ['/login', '/register'].includes(location.pathname)
    ? location.pathname.slice(1)
    : ['login', 'register'].includes(halamanState) ? 'lagu' : halamanState;

  useEffect(() => {
    if (token && ['/login', '/register'].includes(location.pathname)) navigate('/');
  }, [token, location.pathname, navigate]);

  useEffect(() => {
    if (!token) return undefined;

    let masihAktif = true;
    permintaanApi('/api/auth/me', { token })
      .then((account) => {
        if (masihAktif) setUser(account);
      })
      .catch(() => {
        sessionStorage.removeItem('ruangMusikToken');
        if (masihAktif) {
          setToken('');
          setUser(null);
          setAuthNotice('Sesi login berakhir. Silakan masuk kembali.');
          setHalamanState('login');
          navigate('/login');
        }
      })
      .finally(() => {
        if (masihAktif) setAuthLoading(false);
      });

    return () => { masihAktif = false; };
  }, [token, navigate]);

  useEffect(() => {
    let masihAktif = true;

    async function muatData() {
      setLoading(true);
      setError('');

      try {
        const [daftarLagu, daftarArtis, daftarAlbum] = await Promise.all([
          ambilData('songs'),
          ambilData('artists'),
          ambilData('albums'),
        ]);
        if (masihAktif) {
          setLagu(daftarLagu);
          setArtis(daftarArtis);
          setAlbums(daftarAlbum);
        }
      } catch (err) {
        if (masihAktif) setError(err.message || 'Tidak dapat memuat data.');
      } finally {
        if (masihAktif) setLoading(false);
      }
    }

    muatData();
    return () => { masihAktif = false; };
  }, [refreshKey]);

  const daftarAlbum = kelompokkanAlbum(albums, lagu);
  const dataAktif = halaman === 'lagu' ? lagu : halaman === 'artis' ? artis : daftarAlbum;
  const kataKunci = pencarian.trim().toLocaleLowerCase('id');
  const dataTersaring = dataAktif.filter((item) => {
    const teks = halaman === 'lagu'
      ? [item.judul, item.artisId?.namaArtis, item.albumId?.namaAlbum, item.tahunRilis]
      : halaman === 'artis'
        ? [item.namaArtis, item.genre, item.deskripsi]
        : [item.namaAlbum, item.namaArtis, ...item.lagu.map((laguItem) => laguItem.judul), item.tahunAwal, item.tahunAkhir];
    return teks.some((nilai) => String(nilai || '').toLocaleLowerCase('id').includes(kataKunci));
  });

  function gantiHalaman(nilai) {
    if ((nilai === 'form' || nilai === 'edit') && !token) {
      setPendingPage(nilai);
      setHalamanState('login');
      navigate('/login');
      setPencarian('');
      return;
    }
    setHalamanState(nilai);
    navigate(nilai === 'login' || nilai === 'register' ? `/${nilai}` : '/');
    setPencarian('');
  }

  async function selesaikanLogin(accessToken) {
    const account = await permintaanApi('/api/auth/me', { token: accessToken });
    sessionStorage.setItem('ruangMusikToken', accessToken);
    setToken(accessToken);
    setUser(account);
    setAuthNotice('');
    setHalamanState(pendingPage);
    navigate('/');
    setPendingPage('lagu');
  }

  function keluar(notice = '') {
    sessionStorage.removeItem('ruangMusikToken');
    setToken('');
    setUser(null);
    setAuthNotice(notice);
    setHalamanState(notice ? 'login' : 'lagu');
    navigate(notice ? '/login' : '/');
    setPendingPage('lagu');
  }

  function mulaiEdit(item) {
    setEditItem(item);
    gantiHalaman('edit');
  }

  function selesaiSimpan(kategori) {
    setEditItem(null);
    setAksiStatus({ type: '', message: '' });
    setRefreshKey((key) => key + 1);
    setHalamanState(kategori);
    navigate('/');
  }

  async function hapusData(kategori, item) {
    const namaItem = item.judul || item.namaArtis;
    if (!window.confirm(`Hapus "${namaItem}"? Tindakan ini tidak dapat dibatalkan.`)) return;

    setAksiStatus({ type: '', message: '' });
    try {
      await permintaanApi(`/api/${kategori === 'lagu' ? 'songs' : 'artists'}/${item._id}`, { method: 'DELETE', token });
      setAksiStatus({ type: 'success', message: `${kategori === 'lagu' ? 'Lagu' : 'Artis'} berhasil dihapus.` });
      setRefreshKey((key) => key + 1);
    } catch (deleteError) {
      setAksiStatus({ type: 'error', message: deleteError.message || 'Data gagal dihapus.' });
      if (deleteError.status === 401) keluar('Sesi login berakhir. Silakan masuk kembali.');
    }
  }

  const halamanKoleksi = ['lagu', 'artis', 'album'].includes(halaman);
  const judulHalaman = {
    lagu: 'Semua lagu',
    artis: 'Daftar artis',
    album: 'Koleksi album',
    login: 'Login',
    register: 'Daftar pengguna',
    form: 'Tambah data',
    edit: 'Edit data',
  }[halaman];

  if (!token && ['/login', '/register'].includes(location.pathname)) {
    return <AuthPage halaman={halaman} onNavigate={gantiHalaman} onLogin={selesaikanLogin} notice={authNotice} />;
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#beranda" aria-label="Ruang Musik, beranda">
          <span className="brand-mark" aria-hidden="true">rm</span>
          <span>Ruang<span className="brand-light">musik</span></span>
        </a>
        <p className="nav-caption">PERPUSTAKAAN</p>
        <nav className="side-nav" aria-label="Navigasi data">
          <button className={halaman === 'lagu' ? 'nav-item active' : 'nav-item'} onClick={() => gantiHalaman('lagu')}>
            <span className="nav-symbol" aria-hidden="true">♫</span> Lagu <span className="nav-count">{lagu.length}</span>
          </button>
          <button className={halaman === 'artis' ? 'nav-item active' : 'nav-item'} onClick={() => gantiHalaman('artis')}>
            <span className="nav-symbol artist-symbol" aria-hidden="true">◉</span> Artis <span className="nav-count">{artis.length}</span>
          </button>
          <button className={halaman === 'album' ? 'nav-item active' : 'nav-item'} onClick={() => gantiHalaman('album')}>
            <span className="nav-symbol artist-symbol" aria-hidden="true">▤</span> Album <span className="nav-count">{daftarAlbum.length}</span>
          </button>
          <button className={halaman === 'form' ? 'nav-item active' : 'nav-item'} onClick={() => gantiHalaman('form')}>
            <span className="nav-symbol" aria-hidden="true">＋</span> Tambah data
          </button>
        </nav>
        <div className="sidebar-note">
          <span className="note-dot" />
          <span>Koleksi musik<br /><strong>selalu diperbarui</strong></span>
        </div>
        <div className="sidebar-footer">KATALOG MUSIK <span>•</span> 2026</div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb">PERPUSTAKAAN <span>/</span> {halaman.toUpperCase()}</div>
          <div className="topbar-actions">
            <div className="api-status"><span className={error ? 'status-dot offline' : 'status-dot'} /> {error ? 'API tidak terhubung' : 'Terhubung ke API'}</div>
            {token ? (
              <>
                <div className="profile-summary">
                  <img className="profile-avatar" src={user?.avatar || '/profile-avatar.svg'} alt="" />
                  <span className="profile-username">{authLoading ? 'Memeriksa sesi...' : user?.username || 'Sesi aktif'}</span>
                </div>
                <button className="session-exit" type="button" onClick={() => keluar()} aria-label="Logout">Keluar</button>
              </>
            ) : (
              <nav className="account-nav" aria-label="Navigasi akun">
                <button className={halaman === 'login' ? 'account-link selected' : 'account-link'} type="button" onClick={() => gantiHalaman('login')}>Login</button>
                <button className={halaman === 'register' ? 'account-link account-register selected' : 'account-link account-register'} type="button" onClick={() => gantiHalaman('register')}>Register</button>
              </nav>
            )}
          </div>
        </header>

        <section className="page-content">
          <div className="page-heading">
            <div>
              <p className="eyebrow">{halamanKoleksi ? 'KOLEKSI KAMU' : 'FORMULIR'}</p>
              <h1>{judulHalaman}<span className="heading-period">.</span></h1>
              <p className="intro">
                {halaman === 'lagu' && 'Jelajahi lagu dan detail yang ada di perpustakaan.'}
                {halaman === 'artis' && 'Kenali para artis dalam koleksi musik.'}
                {halaman === 'album' && 'Album dan daftar lagu yang dikelompokkan berdasarkan artis.'}
                {halaman === 'login' && 'Masuk menggunakan akun yang sudah terdaftar.'}
                {halaman === 'register' && 'Buat akun pengguna baru.'}
                {halaman === 'form' && 'Tambahkan lagu atau artis ke katalog musik.'}
              </p>
            </div>
            {halamanKoleksi && (
              <button className="refresh-button" type="button" onClick={() => setRefreshKey((key) => key + 1)} disabled={loading} aria-label="Muat ulang data" title="Muat ulang data">
                <span className={loading ? 'refresh-icon spinning' : 'refresh-icon'} aria-hidden="true">↻</span>
                <span>Muat ulang</span>
              </button>
            )}
          </div>

          {halamanKoleksi ? <>
          <section className="summary-row" aria-label="Ringkasan koleksi">
            <div className="summary-item"><span className="summary-label">{halaman === 'album' ? 'TOTAL ALBUM' : 'TOTAL LAGU'}</span><strong>{(halaman === 'album' ? daftarAlbum.length : lagu.length).toString().padStart(2, '0')}</strong></div>
            <div className="summary-item"><span className="summary-label">TOTAL ARTIS</span><strong>{artis.length.toString().padStart(2, '0')}</strong></div>
            <div className="summary-footnote"><span className="mini-wave">〰</span> Musik, tersusun rapi.</div>
          </section>

          <section className="collection-section">
            {aksiStatus.message && <p className={`form-feedback ${aksiStatus.type}`} role="status">{aksiStatus.message}</p>}
            <div className="collection-toolbar">
              <div className="section-title">
                <h2>{halaman === 'lagu' ? 'Daftar lagu' : halaman === 'artis' ? 'Daftar artis' : 'Daftar album'}</h2>
                <span className="result-count">{dataTersaring.length}</span>
              </div>
              <label className="search-box">
                <span className="search-icon" aria-hidden="true">⌕</span>
                <input
                  type="search"
                  placeholder={halaman === 'lagu' ? 'Cari judul, artis, album...' : halaman === 'artis' ? 'Cari nama atau genre...' : 'Cari album, artis, atau lagu...'}
                  value={pencarian}
                  onChange={(event) => setPencarian(event.target.value)}
                  aria-label="Cari dalam koleksi"
                />
                <kbd>/</kbd>
              </label>
            </div>

            {loading ? (
              <div className="message-state"><span className="loader" /> Memuat koleksi...</div>
            ) : error ? (
              <div className="message-state error-state">
                <strong>Data belum dapat dimuat</strong>
                <span>{error}. Pastikan backend berjalan di port 3000.</span>
                <button type="button" onClick={() => setRefreshKey((key) => key + 1)}>Coba lagi</button>
              </div>
            ) : dataTersaring.length === 0 ? (
              <div className="message-state empty-state">
                <span className="empty-mark" aria-hidden="true">♫</span>
                <strong>{kataKunci ? 'Tidak ada hasil yang cocok' : 'Belum ada data'}</strong>
                <span>{kataKunci ? 'Coba kata kunci yang berbeda.' : 'Data yang ditambahkan akan muncul di sini.'}</span>
              </div>
            ) : halaman === 'album' ? (
              <DaftarAlbum data={dataTersaring} />
            ) : (
              halaman === 'lagu' ? (
                <TabelLagu
                  data={dataTersaring}
                  onEdit={token ? mulaiEdit : undefined}
                  onDelete={user?.role === 'admin' ? (item) => hapusData('lagu', item) : undefined}
                />
              ) : (
                <TabelArtis
                  data={dataTersaring}
                  onEdit={token ? mulaiEdit : undefined}
                  onDelete={user?.role === 'admin' ? (item) => hapusData('artis', item) : undefined}
                />
              )
            )}
            {!loading && !error && dataTersaring.length > 0 && (
              <div className="table-footer">Menampilkan <strong>{dataTersaring.length}</strong> dari <strong>{dataAktif.length}</strong> data</div>
            )}
          </section>
          </> : halaman === 'login' ? <FormLogin onLogin={selesaikanLogin} notice={authNotice} /> : halaman === 'register' ? <FormRegister /> : !token ? <FormLogin onLogin={selesaikanLogin} notice={authNotice} /> : halaman === 'edit' && editItem ? (
            <FormData
              key={`edit-${editItem._id}`}
              artists={artis}
              albums={albums}
              token={token}
              initialItem={editItem}
              onSaved={selesaiSimpan}
              onUnauthorized={() => keluar('Sesi login berakhir. Silakan masuk kembali.')}
              onCancel={() => {
                const kategori = editItem.namaArtis ? 'artis' : 'lagu';
                setEditItem(null);
                setHalamanState(kategori);
                navigate('/');
              }}
            />
          ) : (
            <FormData
              key="create"
              artists={artis}
              albums={albums}
              token={token}
              onSaved={selesaiSimpan}
              onUnauthorized={() => keluar('Sesi login berakhir. Silakan masuk kembali.')}
            />
          )}
          <footer className="page-footer">RUANG NADA <span>—</span> PERPUSTAKAAN MUSIK PRIBADI</footer>
        </section>
      </main>
    </div>
  );
}