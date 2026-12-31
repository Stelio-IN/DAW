import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff, KeyRound, LockKeyhole, Mail, Save, ShieldCheck, UserRound } from "lucide-react";
import { getToken, saveUser, clearUser } from "../services/userStorage";
import { notify } from "../services/alerts";

const url = "http://localhost:3005/api/users/profile";

export default function Profile() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [visible, setVisible] = useState({});
  const [changePassword, setChangePassword] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const token = getToken();

  useEffect(() => {
    const controller = new AbortController();
    fetch(url, { headers: { Authorization: "Bearer " + token }, signal: controller.signal })
      .then(async response => {
        if (controller.signal.aborted || token !== getToken()) return;
        if ([401,403].includes(response.status)) {
          clearUser();
          navigate("/login", { replace: true, state: { from: pathname } });
          return;
        }
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (!controller.signal.aborted) setProfile(data);
      })
      .catch(() => { if (!controller.signal.aborted) setError("Não foi possível carregar o perfil."); });
    return () => controller.abort();
  }, [attempt, token, navigate, pathname]);

  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const values = {
      username: fields.get("username").trim(),
      email: fields.get("email").trim(),
      currentPassword: fields.get("currentPassword"),
    };
    if (!values.username) return setError("Indique o seu nome.");
    if (changePassword) {
      values.newPassword = fields.get("newPassword");
      if (values.newPassword !== fields.get("confirm")) return setError("As palavras-passe não coincidem.");
    }
    setSaving(true);
    setError("");
    try {
      const response = await fetch(url, {
        method: "PUT",
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (token !== getToken()) return;
      if ([401,403].includes(response.status)) {
        clearUser();
        navigate("/login", { replace: true, state: { from: pathname } });
        return;
      }
      const data = await response.json();
      if (!response.ok) return setError(data.message || "Não foi possível guardar as alterações.");
      if (token !== getToken()) return;
      saveUser({ ...data.user, token: data.token });
      form.reset();
      setProfile(data.user);
      setVisible({});
      setChangePassword(false);
      notify("Perfil actualizado com sucesso.", "success");
      if (form.isConnected) navigate(pathname, { replace: true });
    } catch {
      setError("Não foi possível guardar as alterações. Verifique a ligação.");
    } finally {
      setSaving(false);
    }
  }

  function password(name, label, placeholder) {
    return <div className="account-field">
      <label htmlFor={name}>{label}</label>
      <div><LockKeyhole />
        <input id={name} name={name} required type={visible[name] ? "text" : "password"}
          autoComplete={name === "currentPassword" ? "current-password" : "new-password"}
          minLength={name === "currentPassword" ? 1 : 8} placeholder={placeholder} />
        <button type="button" aria-label={(visible[name] ? "Ocultar " : "Mostrar ") + label.toLowerCase()}
          onClick={() => setVisible(prev => ({ ...prev, [name]: !prev[name] }))}>
          {visible[name] ? <EyeOff /> : <Eye />}
        </button>
      </div>
    </div>;
  }

  const admin = pathname.startsWith("/admin/");
  return <div className="account-page">
    <Link to={admin ? "/admin/dashboard" : "/"}><ArrowLeft /> {admin ? "Painel" : "Início"}</Link>
    <h1>Meu perfil</h1>
    {!profile ? error ? <div role="alert">{error} <button onClick={() => {
      setError(""); setAttempt(n => n + 1);
    }}>Tentar novamente</button></div> : <p role="status">A carregar perfil…</p> :
    <div className="account-layout">
      <aside>
        <span aria-hidden="true">{profile.username?.trim().split(/\s+/).slice(0,2).map(word => word[0]).join("").toUpperCase()}</span>
        <h2>{profile.username}</h2>
        <p>{profile.email}</p>
        <b><ShieldCheck /> {admin ? "Administrador" : "Cliente"}</b>
      </aside>
      <form onSubmit={submit} key={profile.username + ":" + profile.email} onReset={() => {
        setVisible({});
        setChangePassword(false);
        setError("");
      }}>
        <h2><UserRound /> Dados da conta</h2>
        <div className="account-field">
          <label htmlFor="username">Nome</label>
          <div><UserRound /><input required id="username" name="username" maxLength={255} autoComplete="name" defaultValue={profile.username} placeholder="O seu nome" /></div>
        </div>
        <div className="account-field">
          <label htmlFor="email">E-mail</label>
          <div><Mail /><input required id="email" name="email" type="email" maxLength={254} autoComplete="username" defaultValue={profile.email} placeholder="nome@exemplo.com" /></div>
        </div>
        <h2 className="account-security"><KeyRound /> Segurança</h2>
        <label className="account-change"><input type="checkbox" role="switch" checked={changePassword} onChange={e => {
          setChangePassword(e.target.checked); setVisible({}); setError("");
        }} /> Alterar palavra-passe</label>
        {changePassword && <>
          {password("newPassword", "Nova palavra-passe", "Pelo menos 8 caracteres")}
          {password("confirm", "Confirmar nova palavra-passe", "Repita a nova palavra-passe")}
        </>}
        {password("currentPassword", "Palavra-passe actual", "Confirme para guardar")}
        {error && <p role="alert">{error}</p>}
        <div className="account-actions">
          <button type="reset" className="account-reset" disabled={saving}>Descartar alterações</button>
          <button type="submit" className="account-save" disabled={saving}><Save /> {saving ? "A guardar…" : "Guardar alterações"}</button>
        </div>
      </form>
    </div>}
  </div>;
}
