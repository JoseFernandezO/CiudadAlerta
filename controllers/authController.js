const supabase = require('../config/supabase');

exports.showLogin = (req, res) => {
  res.render('citizen/auth/login', { error: null });
};

exports.showRegister = (req, res) => {
  res.render('citizen/auth/register', { error: null });
};

exports.register = async (req, res) => {
  const { nombre, ci, email, password } = req.body;

  try {
    if (!nombre || !ci || !email || !password) {
      return res.render('citizen/auth/register', {
        error: 'Todos los campos son obligatorios'
      });
    }

    if (!password || password.length < 8) {
      return res.render('citizen/auth/register', {
        error: 'La contraseña debe tener al menos 8 caracteres'
      });
    }

    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true
    });

    if (error) {
      return res.render('citizen/auth/register', { error: error.message });
    }

    const { error: usuarioError } = await supabase.from('usuarios').insert({
      id: data.user.id,
      nombre,
      ci,
      email,
      rol: 'ciudadano'
    });

    if (usuarioError) {
      await supabase.auth.admin.deleteUser(data.user.id);
      return res.render('citizen/auth/register', { error: usuarioError.message });
    }

    res.redirect('/auth/login');
  } catch (e) {
    res.render('citizen/auth/register', { error: e.message });
  }
};

exports.login = async (req, res) => {
  const { email, password } = req.body;

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      return res.render('citizen/auth/login', { error: error.message });
    }

    const { data: usuario, error: usuarioError } = await supabase
        .from('usuarios')
        .select('*')
        .eq('id', data.user.id)
        .single();

    if (usuarioError || !usuario) {
      return res.render('citizen/auth/login', {
        error: 'Tu cuenta existe en Auth pero no tiene perfil en usuarios. Debes crear el perfil.'
      });
    }

    req.session.usuario = usuario;
    req.session.supabase_token = data.session.access_token;

    if (usuario.rol === 'admin') return res.redirect('/admin/dashboard');
    return res.redirect('/reportes');
  } catch (e) {
    res.render('citizen/auth/login', { error: e.message });
  }
};

exports.logout = (req, res) => {
  req.session.destroy(() => res.redirect('/auth/login'));
};