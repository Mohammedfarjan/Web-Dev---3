import { useEffect, useState } from 'react';
import api, { errMsg } from '../api';

export default function Admin() {
  const [users, setUsers] = useState([]);
  const [err, setErr] = useState('');

  const load = () => api.get('/admin/users').then((r) => setUsers(r.data)).catch((e) => setErr(errMsg(e)));
  useEffect(() => { load(); }, []);

  const remove = async (u) => {
    if (!window.confirm(`${u.name} aur uska saara data delete karein?`)) return;
    try {
      await api.delete('/admin/users/' + u.id);
      load();
    } catch (e) {
      setErr(errMsg(e));
    }
  };

  return (
    <>
      <h1>Admin: users</h1>
      {err && <div className="alert">{err}</div>}
      <section className="card table-wrap">
        <table>
          <thead><tr><th>Naam</th><th>Email</th><th>Role</th><th className="num">Transactions</th><th></th></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.name}</td><td>{u.email}</td><td>{u.role}</td><td className="num">{u.transactions}</td>
                <td className="actions">{u.role !== 'admin' && <button className="link danger" onClick={() => remove(u)}>Delete</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
