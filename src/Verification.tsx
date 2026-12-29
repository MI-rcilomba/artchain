import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Contract, JsonRpcProvider, sha256 } from 'ethers';
import artChainAbi from './abi/ArtChain.json';

type Artwork = {
  id: number;
  title: string;
  registrant: string;
  imageCID: string;
  fileHash: string;
  timestamp: number;
};

export default function Verification() {
  const [id, setId] = useState('1');
  const [artwork, setArtwork] = useState<Artwork | null>(null);
  const [error, setError] = useState('');
  const [fileResult, setFileResult] = useState('');
  const [loading, setLoading] = useState(false);

  async function findArtwork(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setArtwork(null);
    setFileResult('');
    setError('');
    setLoading(true);

    try {
      const provider = new JsonRpcProvider(
        import.meta.env.VITE_SEPOLIA_RPC_URL,
      );
      const contract = new Contract(
        import.meta.env.VITE_CONTRACT_ADDRESS,
        artChainAbi,
        provider,
      );
      const item = await contract.getArtwork(Number(id));

      setArtwork({
        id: Number(item.id),
        title: String(item.title),
        registrant: String(item.registrant),
        imageCID: String(item.imageCID),
        fileHash: String(item.fileHash),
        timestamp: Number(item.timestamp),
      });
    } catch {
      setError('Kunde inte hitta verket på Sepolia.');
    } finally {
      setLoading(false);
    }
  }

  async function verifyFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file || !artwork) return;

    const hash = sha256(new Uint8Array(await file.arrayBuffer()));
    setFileResult(
      hash.toLowerCase() === artwork.fileHash.toLowerCase()
        ? 'Filen matchar registreringen.'
        : 'Filen matchar inte registreringen.',
    );
  }

  return (
    <section id='verify'>
      <h2>Verifiera ett verk</h2>
      <form onSubmit={findArtwork}>
        <label htmlFor='verify-id'>Verkets ID</label>
        <input
          id='verify-id'
          type='number'
          min='1'
          step='1'
          required
          value={id}
          onChange={(event) => setId(event.target.value)}
        />
        <button type='submit' disabled={loading}>
          {loading ? 'Hämtar...' : 'Hämta verk'}
        </button>
      </form>

      {error && <p role='alert'>{error}</p>}
      {artwork && (
        <article>
          <h3>
            #{artwork.id} – {artwork.title}
          </h3>
          <p>Registrerat av: {artwork.registrant}</p>
          <p>
            Tid: {new Date(artwork.timestamp * 1000).toLocaleString('sv-SE')}
          </p>
          <p>CID: {artwork.imageCID}</p>
          <p>Filhash: {artwork.fileHash}</p>
          <label htmlFor='verify-file'>Välj en fil att jämföra</label>
          <input id='verify-file' type='file' onChange={verifyFile} />
          {fileResult && <p role='status'>{fileResult}</p>}
        </article>
      )}
    </section>
  );
}
