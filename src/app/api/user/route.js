import {
  getUserInfo,
  updateUserInfo,
  syncUserInfo,
} from '@/controllers/userController';

// return user data
// authorization header: token
export async function GET(req) {
  const authHeader = req.headers.get('authorization') || '';

  try {
    const user = await getUserInfo(authHeader);

    return new Response(JSON.stringify(user), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  } catch (err) {
    console.error(err);
    return new Response(
      JSON.stringify({ message: err.message || 'Server error' }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}

export async function POST(req) {
  const authHeader = req.headers.get('authorization') || '';

  try {
    await syncUserInfo(authHeader);
    return new Response(
      JSON.stringify({ message: 'User successfully synced!' }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (err) {
    console.error(err);
    return new Response(
      JSON.stringify({ message: err.message || 'Server error' }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}

export async function PATCH(req) {
  const authHeader = req.headers.get('authorization') || '';
  const body = await req.json();

  try {
    await updateUserInfo(authHeader, body);
    return new Response(
      JSON.stringify({ message: 'User successfully updated!' }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (err) {
    console.error(err);
    return new Response(
      JSON.stringify({ message: err.message || 'Server error' }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}
