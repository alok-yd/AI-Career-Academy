import {
  addDoc, collection, doc, getDoc, getDocs, limit, orderBy, query, setDoc, updateDoc,
} from "firebase/firestore";
import { db, requireFirebase } from "./firebase";

export type WorkspaceItem = {
  id: string;
  title?: string;
  description?: string;
  status?: string;
  createdAt?: number;
  [key: string]: unknown;
};

const safeCollection = (name: string) => {
  if (!/^[a-zA-Z][a-zA-Z0-9_-]{0,48}$/.test(name)) {
    throw new Error("Invalid workspace collection name.");
  }
  return name;
};

export async function getProfile(uid: string) {
  const { db } = requireFirebase();
  const snapshot = await getDoc(doc(db, "users", uid));
  return snapshot.exists() ? snapshot.data() : null;
}

export async function saveProfile(uid: string, values: Record<string, unknown>) {
  const { db } = requireFirebase();
  await setDoc(doc(db, "users", uid), {
    ...values,
    updatedAt: Date.now(),
  }, { merge: true });
}

export async function listItems<T extends WorkspaceItem = WorkspaceItem>(uid: string, name: string): Promise<T[]> {
  const { db } = requireFirebase();
  const target = collection(db, "users", uid, safeCollection(name));
  const result = await getDocs(query(target, orderBy("createdAt", "desc"), limit(100)));
  return result.docs.map(item => ({ id: item.id, ...item.data() }) as T);
}

export async function addItem<T extends Record<string, unknown>>(uid: string, name: string, values: T) {
  const { db } = requireFirebase();
  const ref = await addDoc(collection(db, "users", uid, safeCollection(name)), {
    ...values,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  });
  return { id: ref.id, ...values };
}

export async function patchItem(uid: string, name: string, id: string, values: Record<string, unknown>) {
  const { db } = requireFirebase();
  await updateDoc(doc(db, "users", uid, safeCollection(name), id), {
    ...values,
    updatedAt: Date.now(),
  });
}

export async function listCommunityPosts() {
  const { db } = requireFirebase();
  const result = await getDocs(query(collection(db, "communityPosts"), orderBy("createdAt", "desc"), limit(50)));
  return result.docs.map(item => ({ id: item.id, ...item.data() }));
}

export async function addCommunityPost(uid: string, author: string, body: string) {
  const { db } = requireFirebase();
  const ref = await addDoc(collection(db, "communityPosts"), {
    authorId: uid,
    author,
    body: body.slice(0, 2000),
    createdAt: Date.now(),
  });
  return { id: ref.id, authorId: uid, author, body, createdAt: Date.now() };
}
