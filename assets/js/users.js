const Users = {
  getAll() {
    try {
      return JSON.parse(localStorage.getItem('cp_users')) || [];
    } catch {
      return [];
    }
  },

  saveAll(users) {
    localStorage.setItem('cp_users', JSON.stringify(users));
  },

  register(name, phone, email, password) {
    const users = this.getAll();
    if (users.find(u => u.email === email || u.phone === phone)) {
      return { success: false, message: 'User with this email or phone already exists.' };
    }
    const newUser = {
      id: Date.now().toString(),
      name,
      phone,
      email,
      password, // In a real app, hash this!
      joined: new Date().toISOString()
    };
    users.push(newUser);
    this.saveAll(users);
    return { success: true, user: newUser };
  },

  login(identifier, password) {
    const users = this.getAll();
    const user = users.find(u => (u.email === identifier || u.phone === identifier) && u.password === password);
    if (user) {
      localStorage.setItem('cp_currentUser', JSON.stringify(user));
      return { success: true, user };
    }
    return { success: false, message: 'Invalid credentials.' };
  },

  getCurrentUser() {
    try {
      return JSON.parse(localStorage.getItem('cp_currentUser'));
    } catch {
      return null;
    }
  },

  logout() {
    localStorage.removeItem('cp_currentUser');
  }
};
