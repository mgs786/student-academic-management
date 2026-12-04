import { useState } from "react";

export default function EditCapacityButton({ sbuClass, onUpdateCapacity }) {
  const [isEditing, setIsEditing] = useState(false);
  const [capacity, setCapacity] = useState(sbuClass.enrolledCapacity);

  function handleSave() {
    onUpdateCapacity(sbuClass._id, capacity);
    setIsEditing(false);
  }
  return (
    <>
      <div className="text-center">
        {isEditing ? (
          <div className="flex items-center justify-center gap-2">
            <input
              type="text"
              value={capacity}
              onChange={(e) => setCapacity(Number(e.target.value))}
              className="w-10 rounded border px-1 text-center"
            />
            <button onClick={handleSave} className="rounded">
              Save
            </button>
          </div>
        ) : (
          <button onClick={() => setIsEditing(true)} className="rounded border px-2 py-1">
            Edit
          </button>
        )}
      </div>
    </>
  );
}
