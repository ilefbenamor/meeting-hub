import { useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import axios from 'axios';

function App() {
  const [user, setUser] = useState(null);
  const [error, setError] = useState(null);

  const handleSuccess = async (credentialResponse) => {
    try {
      // Envoi du token Google vers ton endpoint Django
      const res = await axios.post('http://127.0.0.1:8000/api/auth/google/', {
        credential: credentialResponse.credential,
      });

      console.log("Connexion réussie :", res.data);

      // Stocker les JWT SimpleJWT dans le navigateur
      localStorage.setItem('access_token', res.data.access);
      localStorage.setItem('refresh_token', res.data.refresh);
      setUser(res.data.user);
      setError(null);
    } catch (err) {
      console.error(err);
      setError("Erreur lors de l'authentification côté serveur.");
    }
  };

  return (
    <div style={{ textAlign: 'center', marginTop: '80px', fontFamily: 'Arial, sans-serif' }}>
      <h1>Meeting Copilot</h1>
      
      {!user ? (
        <div>
          <p>Connecte-toi avec ton compte Google :</p>
          {error && <p style={{ color: 'red' }}>{error}</p>}
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: '20px' }}>
            <GoogleLogin
              onSuccess={handleSuccess}
              onError={() => setError("Échec de connexion Google")}
            />
          </div>
        </div>
      ) : (
        <div style={{ background: '#e8f5e9', padding: '20px', borderRadius: '8px', display: 'inline-block' }}>
          <h2>Bienvenue, {user.first_name || user.email} !</h2>
          <p>Email : {user.email}</p>
          <p>ID Utilisateur en BD : {user.id}</p>
          <button 
            onClick={() => { localStorage.clear(); setUser(null); }}
            style={{ padding: '8px 16px', cursor: 'pointer', background: '#d32f2f', color: '#fff', border: 'none', borderRadius: '4px' }}
          >
            Se déconnecter
          </button>
        </div>
      )}
    </div>
  );
}

export default App;