import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, CircleAlert, CircleCheck, Eye, EyeOff, LockKeyhole, LogOut, Mail, UserRound } from "lucide-react";
import PropTypes from "prop-types";
import { saveUser, getUser, clearUser } from "../../services/userStorage";
import portrait from "../../assets/img/pose1.webp";

function Field({ icon: Icon, label, name, type = "text", ...props }) {
  const [visible, setVisible] = useState(false);
  return <div className="cx-field">
    <div>
      <Icon />
      <input id={name} name={name} aria-label={label} required type={visible ? "text" : type} {...props} />
      {type === "password" && <button type="button" aria-label={(visible ? "Ocultar " : "Mostrar ") + label.toLowerCase()}
        onClick={() => setVisible(!visible)}>{visible ? <EyeOff /> : <Eye />}</button>}
    </div>
  </div>;
}
Field.propTypes = { icon: PropTypes.elementType, label: PropTypes.string, name: PropTypes.string, type: PropTypes.string };

export default function Login() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const user = getUser();
  const [register, setRegister] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    const email = fields.get("email").trim();
    const password = fields.get("password");
    const username = fields.get("username")?.trim();
    setError("");
    if (register && !username) return setError("Indique o seu nome.");
    if (register && password !== fields.get("confirmation")) return setError("As palavras-passe não coincidem.");
    setBusy(true);
    try {
      const response = await fetch("http://localhost:3005/api/users" + (register ? "" : "/Entrar"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(register ? { username, email, password } : { email, password }),
      });
      const data = await response.json();
      if (!response.ok) return setError(data.message || "Não foi possível concluir o pedido.");
      if (register) {
        setCreated(email);
        setRegister(false);
        return;
      }
      const { user_id, username: displayName, email: address, tipo_usuario } = data.user;
      saveUser({ token: data.token, user_id, username: displayName, email: address, tipo_usuario });
      const from = state?.from;
      const redirect = typeof from === "string" && /^\/(?:perfil|favoritos|carrinho|minhasCompras|pagamento|loja|jibbitz|(?:produto|jibbitz)\/detalhes\/\d+)(?:\?.*)?$/.test(from) ? from : "/";
      navigate(tipo_usuario === "admin" ? "/admin" : redirect, { replace: true });
    } catch {
      setError("Não foi possível ligar ao servidor. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  return <section className="cx-page auth-screen">
    <div className="cx-auth">
      <div className="auth-visual">
        <img src={portrait} alt="" />
        <span>crocs<sup>™</sup></span>
      </div>
      {user?.token ? <div className="cx-stack">
        <h1>Olá, {user.username || user.email}</h1>
        <Link className="cx-primary" to="/perfil"><UserRound /> Meu perfil</Link>
        <Link className="cx-primary" to="/minhasCompras">Minhas compras <ArrowRight /></Link>
        <button className="cx-text" onClick={() => { clearUser(); navigate("/login", { replace: true }); }}>
          <LogOut /> Terminar sessão
        </button>
      </div> :
      <div className="auth-panel">
        <Link className="auth-home" to="/"><ArrowLeft aria-hidden="true" /> Voltar ao início</Link>
        <div className="auth-tabs" role="group" aria-label="Acesso à conta">
          {["Iniciar sessão", "Criar conta"].map((label, index) =>
            <button type="button" key={label} disabled={busy} aria-pressed={register === Boolean(index)}
              onClick={() => {
                if (register === Boolean(index)) return;
                setRegister(Boolean(index));
                setCreated("");
                setError("");
              }}>{label}</button>)}
        </div>
        <h1>{register ? "Crie a sua conta" : "Boas-vindas"}</h1>
        <p>{register ? "Guarde os seus favoritos e acompanhe os pedidos." : "Entre com o seu e-mail e palavra-passe."}</p>
        <form key={String(register)} onSubmit={submit}>
          {created && !error && <p className="cx-saving" role="status"><CircleCheck /> Conta criada. Já pode entrar.</p>}
          {register && <Field icon={UserRound} label="Nome" name="username" autoComplete="name" placeholder="O seu nome" />}
          <Field icon={Mail} label="E-mail" name="email" type="email" autoComplete="username" placeholder="nome@exemplo.com" defaultValue={created} />
          <Field icon={LockKeyhole} label="Palavra-passe" name="password" type="password"
            autoComplete={register ? "new-password" : "current-password"} placeholder={register ? "Crie uma palavra-passe" : "A sua palavra-passe"} />
          {register && <>
            <Field icon={LockKeyhole} label="Confirmar palavra-passe" name="confirmation" type="password" autoComplete="new-password" placeholder="Repita a palavra-passe" />
            <label className="cx-terms"><input type="checkbox" required /> Aceito os termos de uso e a política de privacidade.</label>
          </>}
          {error && <p role="alert"><CircleAlert />{error}</p>}
          <button className="cx-primary" disabled={busy}>{busy ? "Aguarde…" : register ? "Criar conta" : "Entrar"} <ArrowRight /></button>
        </form>
      </div>}
    </div>
  </section>;
}
