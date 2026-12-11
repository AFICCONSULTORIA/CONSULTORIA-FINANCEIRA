import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { Button } from '../../components/ui/Button';
import { AlertCircle, Loader2 } from 'lucide-react';
import { Logo } from '../../components/ui/Logo';
import { ThemeToggle } from '../../components/ui/ThemeToggle';

/** Formata dígitos no padrão brasileiro: (11) 99999-9999 ou (11) 3333-4444 */
const formatPhoneBR = (value: string): string => {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits.length ? `(${digits}` : '';
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
};

/** Remove espaços extras: "  joão   da  silva " → "joão da silva" */
const normalizeSpaces = (value: string) => value.trim().replace(/\s+/g, ' ');

export const Register: React.FC = () => {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const navigate = useNavigate();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const first = normalizeSpaces(firstName);
    const last = normalizeSpaces(lastName);
    const fullName = `${first} ${last}`;
    const phoneDigits = phone.replace(/\D/g, '');

    if (!first || !last) {
      setError('Informe seu nome e sobrenome.');
      return;
    }

    if (phoneDigits.length < 10 || phoneDigits.length > 11) {
      setError('Informe um telefone válido com DDD, ex: (11) 99999-9999.');
      return;
    }

    setLoading(true);

    // 1. Criar Auth User no Supabase (nome e telefone também nos metadados)
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          first_name: first,
          last_name: last,
          phone,
        },
      },
    });

    if (authError) {
      setError(authError.message);
      setLoading(false);
      return;
    }

    if (authData.user) {
      // 2. Inserir o perfil na tabela customizada 'users'
      const { error: dbError } = await supabase
        .from('users')
        .insert({
          id: authData.user.id,
          full_name: fullName,
          phone,
          email: email,
          role: 'client',
          must_change_password: false
        });

      if (dbError) {
        console.error("Erro ao criar perfil:", dbError);
        setError("Conta criada, mas houve um erro ao salvar o perfil.");
      } else {
        navigate('/onboarding');
      }
    }
    
    setLoading(false);
  };

  return (
    <div style={{ display: 'flex', minHeight: '100dvh', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-app)', padding: '2rem 1rem', position: 'relative' }}>
      <div style={{ position: 'absolute', top: '1.5rem', right: '1.5rem' }}>
        <ThemeToggle />
      </div>

      <div style={{ width: '100%', maxWidth: '400px', padding: '2.5rem 2rem', background: 'var(--bg-card)', borderRadius: 'var(--r-xl)', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-lg)' }}>
        
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '2rem' }}>
          <Logo size={44} showText={false} />
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginTop: '1rem' }}>Crie sua conta</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9375rem' }}>Comece sua jornada financeira</p>
        </div>

        {error && (
          <div style={{ background: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)', padding: '1rem', borderRadius: 'var(--r-md)', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
            <AlertCircle size={18} />
            <span style={{ fontSize: '0.875rem' }}>{error}</span>
          </div>
        )}

        <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          
          <div className="m-stack-xs" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div>
              <label className="afic-label" htmlFor="register-first-name">Nome</label>
              <input
                id="register-first-name"
                type="text"
                required
                autoComplete="given-name"
                autoCapitalize="words"
                value={firstName}
                onChange={e => setFirstName(e.target.value)}
                placeholder="Seu nome"
              />
            </div>
            <div>
              <label className="afic-label" htmlFor="register-last-name">Sobrenome</label>
              <input
                id="register-last-name"
                type="text"
                required
                autoComplete="family-name"
                autoCapitalize="words"
                value={lastName}
                onChange={e => setLastName(e.target.value)}
                placeholder="Seu sobrenome"
              />
            </div>
          </div>

          <div>
            <label className="afic-label" htmlFor="register-phone">Telefone / WhatsApp</label>
            <input
              id="register-phone"
              type="tel"
              required
              inputMode="tel"
              autoComplete="tel-national"
              value={phone}
              onChange={e => setPhone(formatPhoneBR(e.target.value))}
              placeholder="(11) 99999-9999"
            />
          </div>

          <div>
            <label className="afic-label">E-mail</label>
            <input 
              type="email" 
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="seu@email.com"
            />
          </div>
          <div>
            <label className="afic-label">Senha</label>
            <input 
              type="password" 
              required
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              minLength={6}
            />
          </div>
          
          <Button fullWidth style={{ marginTop: '1rem' }} disabled={loading}>
            {loading ? <Loader2 className="anim-spin" size={18} /> : 'Cadastrar'}
          </Button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '2rem', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
          Já possui conta? <Link to="/login" style={{ color: 'var(--brand-primary)', textDecoration: 'none', fontWeight: 600 }}>Faça Login</Link>
        </p>

      </div>
    </div>
  );
};
