<?php

namespace App\Http\Controllers;

use App\Enums\PostStatus;
use App\Models\Post;
use App\Http\Requests\PostRequest;
use App\Http\Resources\PostResource;
use App\Http\Resources\PostSingleResource;
use App\Http\Resources\TagListResource;
use App\Models\Category;
use App\Models\Tag;
use App\Support\ImageUploader;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class PostController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $isTrashed = $request->boolean('trashed');
        $query = $isTrashed
            ? Post::onlyTrashed()->with(['tags', 'category', 'user'])->latest('deleted_at')
            : Post::with(['tags', 'category', 'user'])->latest();

        if ($request->filled('search')) {
            $search = mb_substr(trim((string) $request->search), 0, 120);
            $query->where('title', 'like', "%{$search}%");
        }

        if ($request->filled('category')) {
            $query->where('category_id', $request->category);
        }

        if (! $isTrashed && $request->filled('status')) {
            $query->where('status', '=', $request->status);
        }

        if ($request->filled('user')) {
            $query->where('user_id', $request->user);
        }

        if ($request->filled('date_from')) {
            $query->whereDate('created_at', '>=', $request->date_from);
        }

        if ($request->filled('date_to')) {
            $query->whereDate('created_at', '<=', $request->date_to);
        }

        $perPage = $request->integer('per_page', 10);
        if ($perPage <= 0) $perPage = 10;

        $posts = $query->paginate($perPage)->withQueryString();

        return inertia('Posts/Index', [
            'posts' => PostResource::collection($posts),
            'categories' => Category::query()->select('id', 'name')->orderBy('name')->get(),
            'trashedCount' => Post::onlyTrashed()->count(),
            'filters' => $request->only(['search', 'category', 'status', 'date_from', 'date_to', 'per_page', 'user', 'trashed']),
        ]);
    }

    /**
     * Show the form for creating a new resource.
     */
    public function create()
    {
        return inertia('Posts/Form', [
            'posts' => new Post,
            'page_settings' => [
                'title' => 'Tambah Postingan',
                'description' => 'Menambahkan postingan blog baru',
                'url' => route('posts.store'),
                'method' => 'POST',
            ],
            'categories' => Category::query()->select('id', 'name')->get(),
            'tags' => TagListResource::collection(Tag::all()),
            'status' => PostStatus::cases(),
        ]);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(PostRequest $request)
    {
        $imagePath = $request->hasFile('image')
            ? ImageUploader::storeOptimized($request->file('image'), 'images/posts', $request->title)
            : $request->image;

        $post = $request->user()->posts()->create([
            'title' => $request->title,
            'description' => $request->description,
            'category_id' => $request->category_id,
            'image' => $imagePath,
            'status' => $request->status,
        ]);

        $post->tags()->attach($request->tags);

        \App\Models\ActivityLog::record('post.create', 'Membuat postingan: ' . $post->title, 'Post', $post->id);
        flashMessage('Success', 'Berhasil menambahkan postingan baru');

        return back();
    }

    /**
     * Display the specified resource.
     */
    public function show(Post $post)
    {
        //
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(Post $post)
    {
        return inertia('Posts/Form', [
            'posts' => PostSingleResource::make($post->load('tags', 'category')),
            'page_settings' => [
                'title' => 'Edit Postingan',
                'description' => 'Mengubah postingan blog',
                'url' => route('posts.update', $post),
                'method' => 'PATCH',
            ],
            'categories' => Category::query()->select('id', 'name')->get(),
            'tags' => TagListResource::collection(Tag::all()),
            'status' => PostStatus::cases(),
        ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(PostRequest $request, Post $post)
    {

        if (($request->hasFile('image') || $request->image === null) && !empty($post->image) && Storage::disk('public')->exists($post->image)) {
            Storage::disk('public')->delete($post->image);
        }

        $imagePath = $request->hasFile('image')
            ? ImageUploader::storeOptimized($request->file('image'), 'images/posts', $request->title)
            : $request->image;

        $post->update([
            'title' => $request->title,
            'description' => $request->description,
            'category_id' => $request->category_id,
            'image' => $imagePath,
            'status' => $request->status,
        ]);

        $post->tags()->sync($request->tags);

        \App\Models\ActivityLog::record('post.update', 'Memperbarui postingan: ' . $post->title, 'Post', $post->id);
        flashMessage('Success', 'Berhasil mengubah postingan blog');

        return back();
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Post $post)
    {
        // if (!empty($post->image) && Storage::disk('public')->exists($post->image)) {
        //     Storage::disk('public')->delete($post->image);
        // }

        $post->delete();

        \App\Models\ActivityLog::record('post.delete', 'Memindahkan postingan ke sampah: ' . $post->title, 'Post', $post->id);
        flashMessage('success', 'Berhasil menghapus postingan ' . $post->title);
        return back();
    }

    /**
     * Restore a soft-deleted post.
     */
    public function restore(int $id)
    {
        $post = Post::onlyTrashed()->findOrFail($id);
        $post->restore();

        \App\Models\ActivityLog::record('post.restore', 'Memulihkan postingan: ' . $post->title, 'Post', $post->id);
        flashMessage('Success', 'Berhasil memulihkan postingan ' . $post->title);
        return back();
    }

    /**
     * Permanently delete a soft-deleted post and its cover image.
     */
    public function forceDelete(int $id)
    {
        $post = Post::onlyTrashed()->findOrFail($id);

        if (!empty($post->image) && Storage::disk('public')->exists($post->image)) {
            Storage::disk('public')->delete($post->image);
        }

        $title = $post->title;
        $post->tags()->detach();
        $post->forceDelete();

        \App\Models\ActivityLog::record('post.force_delete', 'Menghapus permanen postingan: ' . $title, 'Post', $id);
        flashMessage('Success', 'Postingan ' . $title . ' dihapus permanen');
        return back();
    }

    /**
     * Bulk actions on selected posts.
     */
    public function bulkAction(Request $request)
    {
        $request->validate([
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['integer'],
            'action' => ['required', Rule::in(['publish', 'draft', 'pending', 'archived', 'delete', 'restore', 'force_delete'])],
        ]);

        $ids = $request->input('ids', []);
        $action = $request->input('action');

        if ($action === 'restore') {
            $posts = Post::onlyTrashed()->whereIn('id', $ids)->get();
            foreach ($posts as $post) {
                $post->restore();
            }
            flashMessage('Success', "Berhasil memulihkan {$posts->count()} postingan");
        } elseif ($action === 'force_delete') {
            $posts = Post::onlyTrashed()->whereIn('id', $ids)->get();
            foreach ($posts as $post) {
                if (!empty($post->image) && Storage::disk('public')->exists($post->image)) {
                    Storage::disk('public')->delete($post->image);
                }
                $post->tags()->detach();
                $post->forceDelete();
            }
            flashMessage('Success', "Berhasil menghapus permanen {$posts->count()} postingan");
        } elseif ($action === 'delete') {
            $posts = Post::whereIn('id', $ids)->get();
            foreach ($posts as $post) {
                $post->delete();
            }
            flashMessage('Success', "Berhasil memindahkan {$posts->count()} postingan ke sampah");
        } else {
            $statusEnum = PostStatus::from($action);
            $posts = Post::whereIn('id', $ids)->get();
            foreach ($posts as $post) {
                $post->update(['status' => $statusEnum]);
            }
            flashMessage('Success', "Berhasil mengubah status {$posts->count()} postingan ke {$action}");
        }

        return back();
    }

    /**
     * Auto-save post as draft without downgrading non-draft posts.
     */
    public function autosave(Request $request, ?Post $post = null)
    {
        $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'category_id' => ['nullable', 'integer', 'exists:categories,id'],
            'tags' => ['nullable', 'array'],
            'tags.*' => ['integer', 'exists:tags,id'],
        ]);

        $data = [
            'title' => $request->title,
            'description' => $request->description ?? '',
            'category_id' => $request->category_id ?: null,
        ];

        if ($post) {
            // Preserve existing status if post is already published/pending/archived
            if ($post->status !== PostStatus::DRAFT) {
                return response()->json([
                    'id' => $post->id,
                    'saved_at' => now()->format('H:i'),
                    'url' => route('posts.update', $post),
                    'skipped' => true,
                ]);
            }

            $post->update($data);
            if ($request->has('tags') && is_array($request->tags)) {
                $post->tags()->sync($request->tags);
            }
        } else {
            $post = $request->user()->posts()->create([
                ...$data,
                'status' => PostStatus::DRAFT,
            ]);
            if ($request->filled('tags') && is_array($request->tags)) {
                $post->tags()->attach($request->tags);
            }
        }

        return response()->json([
            'id' => $post->id,
            'saved_at' => now()->format('H:i'),
            'url' => route('posts.update', $post),
        ]);
    }
}
