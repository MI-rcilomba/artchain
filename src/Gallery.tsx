import { useEffect, useState } from 'react';
import { Contract, JsonRpcProvider } from 'ethers';
import artChainAbi from './abi/ArtChain.json';

type Artwork = {
  id: number;
  title: string;
  imageCID: string;
  registrant: string;
};

export default function Gallery({ account }: { account: string | null }) {
  const [onlyMine, setOnlyMine] = useState(false);
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadArtworks() {
      try {
        const provider = new JsonRpcProvider(
          import.meta.env.VITE_SEPOLIA_RPC_URL,
        );
        const contract = new Contract(
          import.meta.env.VITE_CONTRACT_ADDRESS,
          artChainAbi,
          provider,
        );

        const count = Number(await contract.artworkCount());
        const ids = Array.from({ length: count }, (_, index) => count - index);

        const items = await Promise.all(
          ids.map(async (id) => {
            const item = await contract.getArtwork(id);
            return {
              id,
              title: String(item.title),
              imageCID: String(item.imageCID),
              registrant: String(item.registrant),
            };
          }),
        );

        if (!cancelled) setArtworks(items);
      } catch {
        if (!cancelled) setError('Kunde inte läsa verk från Sepolia.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadArtworks();
    return () => {
      cancelled = true;
    };
  }, []);

  const visibleArtworks = onlyMine
    ? artworks.filter(
        (artwork) =>
          account !== null &&
          artwork.registrant.toLowerCase() === account.toLowerCase(),
      )
    : artworks;

  return (
    <section id='gallery'>
      <h2>Registrerade verk</h2>
      <button
        type='button'
        aria-pressed={!onlyMine}
        onClick={() => setOnlyMine(false)}
      >
        Alla verk
      </button>
      <button
        type='button'
        aria-pressed={onlyMine}
        onClick={() => setOnlyMine(true)}
      >
        Mina verk
      </button>
      {onlyMine && !account && <p>Anslut MetaMask för att se dina verk.</p>}
      {loading && <p>Laddar verk...</p>}
      {error && <p role='alert'>{error}</p>}
      {!loading && !error && artworks.length === 0 && <p>Inga verk ännu.</p>}
      <div className='artwork-grid'>
        {visibleArtworks.map((artwork) => (
          <figure key={artwork.id}>
            <img
              src={`https://gateway.pinata.cloud/ipfs/${encodeURIComponent(artwork.imageCID)}`}
              alt={artwork.title}
              width={240}
            />
            <figcaption>
              <span className='artwork-id'>
                #{String(artwork.id).padStart(3, '0')}
              </span>{' '}
              <h3>{artwork.title}</h3>
              <p>Registrerat av: {artwork.registrant}</p>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
