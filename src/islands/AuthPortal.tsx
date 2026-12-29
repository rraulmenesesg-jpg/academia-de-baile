import { useEffect, useState } from 'preact/hooks';
import {
  getCurrentSessionUser,
  getDemoAccounts,
  loginDemo,
  registerDemo,
  rutaPorRol,
  type CuentaDemo
} from '../lib/demo-db';

interface AuthPortalProps {
  mode: 'login' | 'register';
}

export default function AuthPortal({ mode }: AuthPortalProps) {
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [cuentas, setCuentas] = useState<CuentaDemo[]>([]);

  useEffect(() => {
    if (mode !== 'login') return;
    const user = getCurrentSessionUser();
    if (user) {
      const dest = rutaPorRol(user.rol);
      if (dest !== '/socios/login') {
        window.location.replace(dest);
        return;
      }
    }
    setCuentas(getDemoAccounts());
  }, [mode]);

  const handleSubmit = async (e: Event) => {
    e.preventDefault();
    setError('');
    setBusy(true);

    if (mode === 'login') {
      const res = await loginDemo(email, password);
      if (res.ok) {
        window.location.href = res.destino;
      } else {
        setBusy(false);
        setError(res.error);
      }
      return;
    }

    const res = await registerDemo(nombre, email, password);
    if (res.ok) {
      window.location.href = '/socios/login';
    } else {
      setBusy(false);
      setError(res.error);
    }
  };

  if (mode === 'register') {
    return (
      <div class="login-card login-card-boxed">
        <div class="login-card-top">
          <span class="login-overline">REGISTRO DE SOCIOS</span>
          <span class="login-symbol" aria-hidden="true">+</span>
        </div>

        <div class="login-heading">
          <h2>Crear cuenta</h2>
          <p>Completa tus datos para registrarte en la academia.</p>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div class="input-group">
            <label class="login-label" htmlFor="reg-nombre">Nombre</label>
            <div class="login-input-wrap">
              <span class="icon" aria-hidden="true">◎</span>
              <input
                id="reg-nombre"
                type="text"
                placeholder="Tu nombre"
                autoComplete="name"
                value={nombre}
                onInput={(e) => setNombre((e.target as HTMLInputElement).value)}
                required
              />
            </div>
          </div>

          <div class="input-group">
            <label class="login-label" htmlFor="reg-email">Correo electrónico</label>
            <div class="login-input-wrap">
              <span class="icon" aria-hidden="true">✉</span>
              <input
                id="reg-email"
                type="email"
                placeholder="tu@correo.com"
                autoComplete="email"
                value={email}
                onInput={(e) => setEmail((e.target as HTMLInputElement).value)}
                required
              />
            </div>
          </div>

          <div class="input-group">
            <label class="login-label" htmlFor="reg-password">Contraseña</label>
            <div class="login-input-wrap">
              <span class="icon" aria-hidden="true">⌑</span>
              <input
                id="reg-password"
                type="password"
                placeholder="Mínimo 6 caracteres"
                autoComplete="new-password"
                value={password}
                onInput={(e) => setPassword((e.target as HTMLInputElement).value)}
                required
              />
            </div>
          </div>

          {error && (
            <p class="form-error" role="alert" aria-live="polite">
              {error}
            </p>
          )}

          <button type="submit" class="login-btn" disabled={busy}>
            <span>{busy ? 'Un momento…' : 'Registrarme'}</span>
            <span class="login-btn-arrow" aria-hidden="true">→</span>
          </button>
        </form>

        <div class="login-footer">
          <p class="footer-link">
            ¿Ya tienes cuenta? <a href="/socios/login">Inicia sesión</a>
          </p>
          <a class="back-to-site" href="/">← Volver al sitio</a>
        </div>
      </div>
    );
  }

  return (
    <section class="login-panel" aria-labelledby="loginTitle">
      <div class="login-card">
        <div class="login-card-top">
          <span class="login-overline">ÁREA DE SOCIOS</span>
          <span class="login-symbol" aria-hidden="true">↗</span>
        </div>

        <div class="login-heading">
          <h2 id="loginTitle">Qué bueno tenerte aquí.</h2>
          <p>Ingresa tus datos para continuar.</p>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div class="input-group">
            <label class="login-label" htmlFor="email">Correo electrónico</label>
            <div class="login-input-wrap">
              <span class="icon" aria-hidden="true">✉</span>
              <input
                id="email"
                name="email"
                type="email"
                placeholder="tu@correo.com"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                value={email}
                onInput={(e) => setEmail((e.target as HTMLInputElement).value)}
                required
              />
            </div>
          </div>

          <div class="input-group">
            <label class="login-label" htmlFor="password">Contraseña</label>
            <div class="login-input-wrap">
              <span class="icon" aria-hidden="true">⌑</span>
              <input
                id="password"
                name="password"
                type="password"
                placeholder="Escribe tu contraseña"
                autoComplete="current-password"
                value={password}
                onInput={(e) => setPassword((e.target as HTMLInputElement).value)}
                required
              />
            </div>
          </div>

          {error && (
            <p class="form-error" role="alert" aria-live="polite">
              {error}
            </p>
          )}

          <button type="submit" class="login-btn" disabled={busy}>
            <span>{busy ? 'Un momento…' : 'Entrar a mi espacio'}</span>
            <span class="login-btn-arrow" aria-hidden="true">→</span>
          </button>
        </form>

        <div class="demo-box">
          <div class="demo-heading">
            <span class="demo-indicator" aria-hidden="true" />
            <p class="demo-titulo">Cuentas de demostración</p>
          </div>
          <p class="demo-description">Selecciona una cuenta para completar los campos de acceso.</p>
          <div class="demo-cuentas">
            {cuentas.map((c) => (
              <button
                key={c.email}
                type="button"
                class="demo-cuenta"
                onClick={() => {
                  setEmail(c.email);
                  setPassword(c.password);
                  setError('');
                }}
              >
                <b>{c.etiqueta}</b>
                <span>{c.email}</span>
              </button>
            ))}
          </div>
        </div>

        <div class="login-footer">
          <p class="footer-link">
            ¿No tienes cuenta? <a href="/socios/register">Solicita tu registro</a>
          </p>
          <a class="back-to-site" href="/">← Volver al sitio público</a>
        </div>
      </div>
      <p class="login-panel-note">ACCESO PRIVADO <span>·</span> ACADEMIA DE BAILE</p>
    </section>
  );
}
