/**
 * /src/app/api/comments/[city]/route.js
 *
 * This file defines the API route for handling comments related to a specific city.
 */
import {
  deleteComment,
  addComment,
  getComments,
  editComment,
} from '@/controllers/commentsController';

/**
 * Get request for fetching comments for a specific city.
 */
export async function GET(request, { params }) {
  const { city } = await params;

  try {
    const comments = await getComments(city);
    return new Response(JSON.stringify({ comments: comments }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ message: err.message || 'Server error' }),
      {
        status: err.status || 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}

export async function POST(request, { params }) {
  // Get the city from the request parameters
  // and the content, stars, postTime, and editTime from the request body
  const { city } = await params;
  const authHeader = req.headers.get('authorization') || '';
  // Validate the city parameter
  if (!city) {
    return new Response(JSON.stringify({ message: 'City is required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  let { content, stars } = await request.json();
  // Set default values for postTime and editTime if not provided
  const postTime = new Date().toISOString();
  const editTime = postTime;

  // Validate the content and stars
  if (!content || !stars || !authHeader) {
    return new Response(
      JSON.stringify({ message: 'Content, uid, and stars are required' }),
      {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }

  // Validate the content and stars
  if (
    typeof content !== 'string' ||
    typeof stars !== 'number' ||
    stars < 1 ||
    stars > 5 ||
    typeof uid !== 'string'
  ) {
    return new Response(
      JSON.stringify({ message: 'Invalid content, uid, or stars' }),
      {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }

  try {
    const commentData = await addComment(
      authHeader,
      content,
      city,
      stars,
      postTime,
      editTime
    );
    return new Response(JSON.stringify({ comment: commentData }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ message: err.message || 'Server error' }),
      {
        status: err.status || 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}

/**
 * DELETE request for deleting a comment.
 * This function is not implemented in this file.
 */
export async function DELETE(request, { params }) {
  const { city } = await params;
  const { commentId } = await request.json();
  const authHeader = req.headers.get('authorization') || '';

  // Validate the city and commentId parameters
  if (!city || !commentId) {
    return new Response(
      JSON.stringify({ message: 'City and commentId are required' }),
      {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }

  // Validate the city parameter
  if (typeof city !== 'string' || typeof commentId !== 'string') {
    return new Response(
      JSON.stringify({ message: 'Invalid city or commentId' }),
      {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }

  // Attempt to delete the comment
  try {
    // Call the deleteComment function from the commentsController
    // and pass the city and commentId to it
    const deleteData = await deleteComment(authHeader, city, commentId);
    return new Response(JSON.stringify({ message: deleteData }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Catch any errors that occur during the process
  } catch (err) {
    return new Response(
      JSON.stringify({ message: err.message || 'Server error' }),
      {
        status: err.status || 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}

/**
 * PATCH request for updating a comment.
 */
export async function PATCH(request, { params }) {
  // Get the city from the request parameters
  // and the content, stars, postTime, and editTime from the request body
  const { city } = await params;

  // Authorization header
  const authHeader = req.headers.get('authorization') || '';
  // Validate the city parameter
  if (!city) {
    return new Response(JSON.stringify({ message: 'City is required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  let { commentId, content, stars } = await request.json();
  // Set default values for postTime and editTime if not provided
  const editTime = new Date().toISOString();

  // Validate the content and stars
  if (!commentId) {
    return new Response(JSON.stringify({ message: 'commentId is required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  // If stars is present check if it is valid
  if (stars && (typeof stars !== 'number' || stars < 1 || stars > 5)) {
    return new Response(JSON.stringify({ message: 'Invalid stars' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  // If content is present check for string
  if (content && typeof content !== 'string') {
    return new Response(JSON.stringify({ message: 'Invalid content' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const commentData = await editComment(
      authHeader,
      commentId,
      city,
      content,
      stars,
      editTime
    );
    return new Response(JSON.stringify({ comment: commentData }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ message: err.message || 'Server error' }),
      {
        status: err.status || 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}
