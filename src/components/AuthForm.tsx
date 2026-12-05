import { useState } from "react";
import { supabase } from "../lib/supabase";

export function AuthForm() {
  const [esRegistro, setEsRegistro] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setMensaje("");

    if (!email.trim() || password.length < 6) {
      setError(
        "Ingresa un correo válido y una contraseña de al menos 6 caracteres.",
      );
      return;
    }

    setCargando(true);

    try {
      if (esRegistro) {
        const { error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });

        if (signUpError) throw signUpError;

        setMensaje("¡Cuenta creada con éxito! Iniciando sesión...");
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (signInError) throw signInError;
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Ocurrió un error al autenticar. Verifica tus datos.";
      setError(msg);
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h2>{esRegistro ? "Crear Cuenta" : "Iniciar Sesión"}</h2>
        <p className="auth-subtitle">
          {esRegistro
            ? "Regístrate para guardar tus tareas en la nube"
            : "Accede a tu espacio de trabajo en TaskFlow"}
        </p>

        {error && <p className="alert-error">{error}</p>}
        {mensaje && <p className="alert-success">{mensaje}</p>}

        <div className="form-group">
          <label htmlFor="email">Correo electrónico</label>
          <input
            id="email"
            type="email"
            placeholder="tu@correo.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="password">Contraseña</label>
          <input
            id="password"
            type="password"
            placeholder="Mínimo 6 caracteres"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <button type="submit" className="btn-primary" disabled={cargando}>
          {cargando ? "Procesando..." : esRegistro ? "Registrarme" : "Entrar"}
        </button>

        <button
          type="button"
          className="btn-link"
          onClick={() => {
            setEsRegistro(!esRegistro);
            setError("");
            setMensaje("");
          }}
        >
          {esRegistro
            ? "¿Ya tienes cuenta? Inicia sesión aquí"
            : "¿No tienes cuenta? Regístrate gratis"}
        </button>
      </form>
    </div>
  );
}
