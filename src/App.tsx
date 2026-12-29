import { useState, type ChangeEvent } from 'react';
import { BrowserProvider, Contract, sha256 } from 'ethers';
import artChainAbi from './abi/ArtChain.json';
import type { FormEvent } from 'react';
import Gallery from './Gallery';
import Verification from './Verification';

function App() {
  const [account, setAccount] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [title, setTitle] = useState('');

  const [fileHash, setFileHash] = useState('');

  async function hashFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setUploadCid('');
    setRegistered(false);

    console.log('Vald fil:', file instanceof File ? file.size : 0);

    if (!file) {
      setFileHash('');
      return;
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    setFileHash(sha256(bytes));
  }

  const [uploadCid, setUploadCid] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [registered, setRegistered] = useState(false);

  async function uploadImage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const file = new FormData(event.currentTarget).get('file');
    if (
      !(file instanceof File) ||
      file.size === 0 ||
      file.size > 4 * 1024 * 1024
    ) {
      setUploadError('Välj en bild på högst 4 MiB.');
      return;
    }

    setUploadCid('');
    setRegistered(false);
    setUploadError('');
    setUploading(true);

    try {
      const hash = sha256(new Uint8Array(await file.arrayBuffer()));
      setFileHash(hash);

      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Kunde inte läsa bilden.'));
        reader.readAsDataURL(file);
      });

      const response = await fetch('/.netlify/functions/upload-artwork', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl, fileHash: hash }),
      });

      const result = (await response.json()) as {
        cid?: string;
        error?: string;
      };
      if (!response.ok || !result.cid) {
        throw new Error(result.error ?? 'Uppladdningen misslyckades.');
      }

      setUploadCid(result.cid);
    } catch (cause) {
      setUploadError(
        cause instanceof Error ? cause.message : 'Uppladdningen misslyckades.',
      );
    } finally {
      setUploading(false);
    }
  }

  async function connectWallet() {
    setAccount(null);
    setError('');

    if (!window.ethereum) {
      setError('MetaMask hittades inte.');
      return;
    }

    try {
      const provider = new BrowserProvider(window.ethereum);

      const network = await provider.getNetwork();
      const expectedChainId = BigInt(import.meta.env.VITE_CHAIN_ID);

      if (network.chainId !== expectedChainId) {
        setError('Välj Sepolia i MetaMask.');
        return;
      }

      const signer = await provider.getSigner();
      const address = await signer.getAddress();
      setAccount(address);
    } catch {
      setError('Anslutningen avbröts eller misslyckades.');
    }
  }

  async function registerArtwork() {
    if (
      registering ||
      registered ||
      !window.ethereum ||
      !account ||
      !uploadCid ||
      !fileHash ||
      !title.trim()
    ) {
      return;
    }

    setRegistering(true);
    setError('');

    try {
      const provider = new BrowserProvider(window.ethereum);
      const network = await provider.getNetwork();

      if (network.chainId !== BigInt(import.meta.env.VITE_CHAIN_ID)) {
        setError('Välj Sepolia i MetaMask.');
        return;
      }

      const signer = await provider.getSigner();
      const contract = new Contract(
        import.meta.env.VITE_CONTRACT_ADDRESS,
        artChainAbi,
        signer,
      );

      const transaction = await contract.registerArtwork(
        title.trim(),
        uploadCid,
        fileHash,
      );

      await transaction.wait();
      setRegistered(true);
      setError('Verket är registrerat på Sepolia!');
    } catch {
      setError('Registreringen avbröts eller misslyckades.');
    } finally {
      setRegistering(false);
    }
  }

  return (
    <main className='artchain'>
      <header>
        <h1>ArtChain</h1>
        <nav aria-label='Huvudmeny'>
          <a href='#register'>Registrera</a>
          <a href='#gallery'>Galleri</a>
          <a href='#verify'>Verifiera</a>
        </nav>
        <button type='button' onClick={connectWallet}>
          Anslut MetaMask
        </button>
      </header>
      <div className='intro'>
        <h2>Registrera och verifiera konstverk</h2>
        <p>Registrera dina verk och utforska deras registreringsinformation.</p>
      </div>
      {account && <p>Plånbok: {account}</p>}
      {error && <p role='alert'>{error}</p>}
      <form id='register' onSubmit={uploadImage}>
        <h2>Registrera ett verk</h2>
        <div className='register-row'>
          <div className='form-field'>
            <label htmlFor='artwork-title'>Titel</label>
            <input
              id='artwork-title'
              name='title'
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              type='text'
              placeholder='Ge ditt verk en titel'
              required
              maxLength={100}
            />
          </div>

          <div className='form-field'>
            <label htmlFor='artwork-image'>Bildfil</label>
            <input
              id='artwork-image'
              name='file'
              type='file'
              accept='image/jpeg,image/png,image/webp'
              required
              onChange={hashFile}
            />
          </div>

          <button type='submit' disabled={uploading}>
            {uploading ? 'Laddar upp...' : 'Ladda upp bild'}
          </button>
        </div>
        {fileHash && <p>Filhash: {fileHash}</p>}
        {uploadCid && (
          <button
            type='button'
            onClick={registerArtwork}
            disabled={!account || registering || registered}
          >
            {registered
              ? 'Registrerat'
              : registering
                ? 'Väntar på MetaMask...'
                : 'Registrera verk på Sepolia'}
          </button>
        )}
        {uploadCid && <p>IPFS CID: {uploadCid}</p>}
        {uploadError && <p role='alert'>{uploadError}</p>}
      </form>
      <Gallery account={account} />
      <Verification />
      <footer className='site-footer'>
        <p>
          Registreringen visar när och med vilken plånbok ett verk
          registrerades. Den bevisar inte upphov eller ägande.
        </p>
        <div className='footer-bottom'>
          <span>© 2026 ArtChain</span>
        </div>
      </footer>
    </main>
  );
}
export default App;
