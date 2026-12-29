import { useState } from 'preact/hooks';
import {
  ETIQUETAS_ROL,
  changeOwnPassword,
  updateOwnProfile,
  type Usuario
} from '../lib/demo-db';
import { formatShortDate, resizeAvatarFile } from '../lib/schedule';

interface ProfileSectionProps {
  user: Omit<Usuario, 'password'>;
  onProfileUpdated: (nextUser: Omit<Usuario, 'password'>) => void;
  onToast: (msg: string, error?: boolean) => void;
}

export default function ProfileSection({ user, onProfileUpdated, onToast }: ProfileSectionProps) {
  const [nombre, setNombre] = useState(user.nombre);
  const [email, setEmail] = useState(user.email);
  const [telefono, setTelefono] = useState(user.telefono ?? '');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user.avatar_url ?? null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileErr, setProfileErr] = useState('');

  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [savingPass, setSavingPass] = useState(false);
  const [passErr, setPassErr] = useState('');

  const isAdmin = user.rol === 'admin';
  const initials = (nombre || user.email).slice(0, 2).toUpperCase();

  const handleFileChange = async (e: Event) => {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    setProfileErr('');
    try {
      const dataUrl = await resizeAvatarFile(file, 200);
      setAvatarUrl(dataUrl);
    } catch {
      setProfileErr('No se pudo procesar la imagen seleccionada.');
    }
  };

  const handleSaveProfile = async (e: Event) => {
    e.preventDefault();
    setProfileErr('');
    setSavingProfile(true);
    const res = await updateOwnProfile(user.id, {
      nombre,
      telefono: telefono || null,
      avatar_url: avatarUrl,
      email: isAdmin ? email : undefined
    });
    setSavingProfile(false);
    if (!res.ok) {
      setProfileErr(res.error);
      return;
    }
    onProfileUpdated(res.user);
    onToast('Perfil actualizado');
  };

  const handleChangePass = async (e: Event) => {
    e.preventDefault();
    setPassErr('');
    if (newPass !== confirmPass) {
      setPassErr('La confirmación de contraseña no coincide.');
      return;
    }
    setSavingPass(true);
    const res = await changeOwnPassword(user.id, currPass, newPass);
    setSavingPass(false);
    if (!res.ok) {
      setPassErr(res.error);
      return;
    }
    setCurrPass('');
    setNewPass('');
    setConfirmPass('');
    onToast('Contraseña actualizada');
  };

  return (
    <div class="profile-layout">
      <form class="profile-card" onSubmit={handleSaveProfile}>
        <h3>Datos de mi perfil</h3>

        <div class="profile-avatar-row">
          <div class="profile-avatar-box" aria-label="Foto de perfil">
            {avatarUrl ? <img src={avatarUrl} alt={user.nombre} /> : <span>{initials}</span>}
          </div>
          <div>
            <label class="btn-fda btn-fda-secondary btn-fda-sm" style={{ display: 'inline-block', cursor: 'pointer' }}>
              Subir foto (máx. 200px)
              <input
                type="file"
                accept="image/*"
                class="cb-sr-only"
                onChange={handleFileChange}
              />
            </label>
            {avatarUrl && (
              <button
                type="button"
                class="btn-fda btn-fda-secondary btn-fda-sm"
                style={{ marginLeft: '8px' }}
                onClick={() => setAvatarUrl(null)}
              >
                Quitar foto
              </button>
            )}
            <span class="profile-field-note">
              Se optimiza automáticamente en el navegador (~200 px) para la demo.
            </span>
          </div>
        </div>

        {profileErr && <div class="form-error" role="alert">{profileErr}</div>}

        <div class="cb-modal-body" style={{ padding: 0 }}>
          <div class="profile-meta-grid">
            <div class="cb-field">
              <label htmlFor="prof-nombre">Nombre completo</label>
              <input
                id="prof-nombre"
                type="text"
                maxLength={80}
                value={nombre}
                onInput={(e) => setNombre((e.target as HTMLInputElement).value)}
                required
              />
            </div>

            <div class="cb-field">
              <label htmlFor="prof-tel">Teléfono</label>
              <input
                id="prof-tel"
                type="tel"
                placeholder="55 0000 0000"
                maxLength={30}
                value={telefono}
                onInput={(e) => setTelefono((e.target as HTMLInputElement).value)}
              />
            </div>
          </div>

          <div class="profile-meta-grid">
            <div class="cb-field">
              <label htmlFor="prof-email">Correo electrónico</label>
              <input
                id="prof-email"
                type="email"
                value={email}
                readOnly={!isAdmin}
                onInput={(e) => setEmail((e.target as HTMLInputElement).value)}
              />
              {!isAdmin && (
                <span class="profile-field-note">Solo el administrador puede cambiar tu correo.</span>
              )}
            </div>

            <div class="cb-field">
              <label htmlFor="prof-rol">Rol en la academia</label>
              <input id="prof-rol" type="text" value={ETIQUETAS_ROL[user.rol]} readOnly />
              <span class="profile-field-note">
                Fecha de alta: {formatShortDate(user.created_at.slice(0, 10))}
              </span>
            </div>
          </div>

          <div style={{ marginTop: '8px' }}>
            <button type="submit" class="btn-fda btn-fda-primary" disabled={savingProfile}>
              {savingProfile ? 'Guardando…' : 'Guardar perfil'}
            </button>
          </div>
        </div>
      </form>

      <form class="profile-card" onSubmit={handleChangePass}>
        <h3>Cambiar mi contraseña</h3>
        {passErr && <div class="form-error" role="alert">{passErr}</div>}

        <div class="cb-modal-body" style={{ padding: 0 }}>
          <div class="cb-field">
            <label htmlFor="pass-curr">Contraseña actual</label>
            <input
              id="pass-curr"
              type="password"
              autoComplete="current-password"
              value={currPass}
              onInput={(e) => setCurrPass((e.target as HTMLInputElement).value)}
              required
            />
          </div>

          <div class="cb-field">
            <label htmlFor="pass-new">Nueva contraseña (mínimo 6)</label>
            <input
              id="pass-new"
              type="password"
              autoComplete="new-password"
              value={newPass}
              onInput={(e) => setNewPass((e.target as HTMLInputElement).value)}
              required
            />
          </div>

          <div class="cb-field">
            <label htmlFor="pass-conf">Confirmar nueva contraseña</label>
            <input
              id="pass-conf"
              type="password"
              autoComplete="new-password"
              value={confirmPass}
              onInput={(e) => setConfirmPass((e.target as HTMLInputElement).value)}
              required
            />
          </div>

          <div style={{ marginTop: '8px' }}>
            <button type="submit" class="btn-fda btn-fda-primary" disabled={savingPass}>
              {savingPass ? 'Actualizando…' : 'Actualizar contraseña'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
