const USERS = ['u1', 'u2'];

type Props = {
  userId: string;
  onChange: (id: string) => void;
};

export function UserPicker({ userId, onChange }: Props) {
  return (
    <label>
      Logged in as:{' '}
      <select value={userId} onChange={e => onChange(e.target.value)}>
        {USERS.map(u => (
          <option key={u} value={u}>
            {u}
          </option>
        ))}
      </select>
    </label>
  );
}