import litellm
import os
import base64
import asyncio
import httpx
from dotenv import load_dotenv

load_dotenv()

# ── Model routing maps ────────────────────────────────────────────────────────

VISION_MODELS = [
    "gemini/gemini-2.5-flash",
    "gemini/gemini-2.0-flash-exp",
]

IMAGE_GEN_MODELS = ["pollinations", "huggingface", "dashscope/qwen-image-v2"]
IMAGE_EDIT_MODELS = ["stability/sd3-img2img", "dashscope/qwen-image-edit"]
VIDEO_GEN_MODELS = ["replicate/svd", "fal/kling-text2video", "fal/kling-img2video"]


# ── Main dispatcher ───────────────────────────────────────────────────────────

async def call_ai(model: str, content: list) -> dict:
    """
    Route request to the correct provider.
    Returns {"result": str, "output_type": "text" | "image" | "video"}
    """
    try:
        # Image editing (photo-in → photo-out)
        if model in IMAGE_EDIT_MODELS:
            result = await edit_image_stability(content)
            return {"result": result, "output_type": "image"}

        # Video generation
        if model in VIDEO_GEN_MODELS:
            result = await generate_video(model, content)
            return {"result": result, "output_type": "video"}

        # Image generation (text → image)
        if model in IMAGE_GEN_MODELS:
            result = await generate_image(model, content)
            return {"result": result, "output_type": "image"}

        # LiteLLM text / vision models
        return await call_litellm(model, content)

    except Exception as e:
        raise Exception(str(e))


# ── LiteLLM (text + vision) ───────────────────────────────────────────────────

async def call_litellm(model: str, content: list) -> dict:
    has_image = any(p.get("type") == "image_url" for p in content)
    model_supports_vision = any(model.startswith(v) for v in VISION_MODELS)

    if has_image and not model_supports_vision:
        raise Exception(
            f"Model '{model}' tidak support gambar. "
            f"Gunakan Gemini 2.5 Flash untuk analisis foto."
        )

    if not has_image:
        text = " ".join(p.get("text", "") for p in content if p.get("type") == "text")
        messages = [{"role": "user", "content": text}]
    else:
        messages = [{"role": "user", "content": content}]

    response = await litellm.acompletion(model=model, messages=messages)
    return {"result": response.choices[0].message.content, "output_type": "text"}


# ── Stability AI — SD3 img2img (photo editing) ────────────────────────────────

async def edit_image_stability(content: list) -> str:
    api_key = os.getenv("STABILITY_API_KEY")
    if not api_key:
        raise Exception("STABILITY_API_KEY belum diset di .env")

    # Extract image bytes and prompt
    image_bytes = None
    prompt_parts = []

    for part in content:
        if part.get("type") == "image_url":
            data_url = part["image_url"]["url"]
            if "," in data_url:
                _, b64 = data_url.split(",", 1)
                image_bytes = base64.b64decode(b64)
        elif part.get("type") == "text" and part.get("text"):
            prompt_parts.append(part["text"])

    if not image_bytes:
        raise Exception("Tidak ada gambar untuk di-edit. Hubungkan Image Node ke Result Node.")
    if not prompt_parts:
        raise Exception("Tidak ada prompt. Hubungkan Prompt Node dengan instruksi editing.")

    prompt = " ".join(prompt_parts)

    async with httpx.AsyncClient(timeout=120.0) as client:
        response = await client.post(
            "https://api.stability.ai/v2beta/stable-image/generate/sd3",
            headers={
                "authorization": f"Bearer {api_key}",
                "accept": "application/json",
            },
            files={"image": ("image.png", image_bytes, "image/png")},
            data={
                "prompt": prompt,
                "mode": "image-to-image",
                "strength": "0.7",
                "output_format": "png",
                "model": "sd3.5-large",
            },
        )

    if response.status_code != 200:
        detail = response.json().get("errors", [response.text])
        raise Exception(f"Stability AI Error: {detail}")

    data = response.json()
    b64_image = data.get("image", "")
    if not b64_image:
        raise Exception("Stability AI tidak mengembalikan gambar.")

    return f"data:image/png;base64,{b64_image}"


# ── Free image generation (text → image) ─────────────────────────────────────

async def generate_image(model: str, content: list) -> str:
    prompt = " ".join(p.get("text", "") for p in content if p.get("type") == "text")
    if not prompt:
        raise Exception("Tidak ada prompt untuk generate gambar.")

    if model == "pollinations":
        safe = prompt.replace(" ", "%20").replace('"', "").replace("'", "")
        url = f"https://image.pollinations.ai/prompt/{safe}?width=1024&height=1024&nologo=true"
        return url  # return raw URL, frontend renders as <img>

    elif model == "huggingface":
        hf_token = os.getenv("HUGGINGFACE_TOKEN")
        if not hf_token:
            raise Exception("HUGGINGFACE_TOKEN belum diset di .env")

        async with httpx.AsyncClient(timeout=120.0) as client:
            resp = await client.post(
                "https://api-inference.huggingface.co/models/stabilityai/stable-diffusion-xl-base-1.0",
                headers={"Authorization": f"Bearer {hf_token}"},
                json={"inputs": prompt},
            )

        if resp.status_code != 200:
            raise Exception(f"HuggingFace Error: {resp.text}")

        b64 = base64.b64encode(resp.content).decode()
        return f"data:image/png;base64,{b64}"

    elif model == "dashscope/qwen-image-v2":
        dashscope_key = os.getenv("DASHSCOPE_API_KEY")
        if not dashscope_key:
            raise Exception("DASHSCOPE_API_KEY belum diset di .env")

        async with httpx.AsyncClient(timeout=60.0) as client:
            resp = await client.post(
                "https://dashscope.aliyuncs.com/api/v1/services/aigc/text-to-image/image-synthesis",
                headers={
                    "Authorization": f"Bearer {dashscope_key}",
                    "Content-Type": "application/json",
                    "X-DashScope-WorkSpace": "enable",
                },
                json={
                    "model": "wanx-v2.1",
                    "input": {"prompt": prompt},
                    "parameters": {
                        "style": "<auto>",
                        "size": "1024*1024",
                        "n": 1,
                    },
                },
            )

        if resp.status_code != 200:
            raise Exception(f"DashScope Error: {resp.text}")

        data = resp.json()
        # Qwen returns {"output": {"results": [{"url": "..."}]}}
        try:
            image_url = data["output"]["results"][0]["url"]
            return image_url  # return URL, frontend renders as <img>
        except (KeyError, IndexError):
            raise Exception(f"DashScope response format error: {data}")

    raise Exception(f"Unknown image gen model: {model}")


# ── Video generation ──────────────────────────────────────────────────────────

async def generate_video(model: str, content: list) -> str:
    if model == "replicate/svd":
        return await _replicate_svd(content)
    elif model == "fal/kling-text2video":
        return await _fal_kling(content, mode="text")
    elif model == "fal/kling-img2video":
        return await _fal_kling(content, mode="image")
    raise Exception(f"Unknown video model: {model}")


async def _replicate_svd(content: list) -> str:
    """Stable Video Diffusion — foto statis → video pendek (img2video)."""
    token = os.getenv("REPLICATE_API_TOKEN")
    if not token:
        raise Exception("REPLICATE_API_TOKEN belum diset di .env")

    image_data_url = None
    for part in content:
        if part.get("type") == "image_url":
            image_data_url = part["image_url"]["url"]
            break

    if not image_data_url:
        raise Exception("Replicate SVD butuh gambar input. Hubungkan Image Node.")

    headers = {
        "Authorization": f"Token {token}",
        "Content-Type": "application/json",
    }

    # Create prediction
    async with httpx.AsyncClient(timeout=30.0) as client:
        resp = await client.post(
            "https://api.replicate.com/v1/predictions",
            headers=headers,
            json={
                "version": "3f0457e4619daac51203dedb472816fd4af51f3ed6fc8498283c07a5b46eb6d1",
                "input": {
                    "input_image": image_data_url,
                    "frames_per_second": 6,
                    "motion_bucket_id": 127,
                    "sizing_strategy": "maintain_aspect_ratio",
                },
            },
        )

    if resp.status_code not in (200, 201):
        raise Exception(f"Replicate Error: {resp.text}")

    prediction = resp.json()
    prediction_id = prediction["id"]
    poll_url = f"https://api.replicate.com/v1/predictions/{prediction_id}"

    # Poll until done (max 5 minutes)
    for _ in range(150):
        await asyncio.sleep(2)
        async with httpx.AsyncClient(timeout=30.0) as client:
            poll = await client.get(poll_url, headers=headers)
        data = poll.json()
        status = data.get("status")

        if status == "succeeded":
            output = data.get("output", [])
            if output:
                return str(output[0])
            raise Exception("Replicate SVD tidak menghasilkan video.")

        if status in ("failed", "canceled"):
            raise Exception(f"Replicate SVD gagal: {data.get('error', 'Unknown error')}")

    raise Exception("Replicate SVD timeout (>5 menit).")


async def _fal_kling(content: list, mode: str) -> str:
    """Kling AI via fal.ai — text→video atau foto→video."""
    fal_key = os.getenv("FAL_KEY")
    if not fal_key:
        raise Exception("FAL_KEY belum diset di .env")

    prompt = " ".join(p.get("text", "") for p in content if p.get("type") == "text")
    image_data_url = next(
        (p["image_url"]["url"] for p in content if p.get("type") == "image_url"), None
    )

    headers = {
        "Authorization": f"Key {fal_key}",
        "Content-Type": "application/json",
    }

    if mode == "image":
        if not image_data_url:
            raise Exception("Kling img2video butuh gambar. Hubungkan Image Node.")
        endpoint = "fal-ai/kling-video/v1.6/standard/image-to-video"
        payload = {
            "prompt": prompt or "animate this image",
            "image_url": image_data_url,
            "duration": "5",
            "aspect_ratio": "16:9",
        }
    else:
        if not prompt:
            raise Exception("Kling text2video butuh prompt. Hubungkan Prompt Node.")
        endpoint = "fal-ai/kling-video/v1.6/standard/text-to-video"
        payload = {
            "prompt": prompt,
            "duration": "5",
            "aspect_ratio": "16:9",
        }

    # Submit to fal queue
    async with httpx.AsyncClient(timeout=30.0) as client:
        resp = await client.post(
            f"https://queue.fal.run/{endpoint}",
            headers=headers,
            json=payload,
        )

    if resp.status_code not in (200, 201):
        raise Exception(f"fal.ai Error: {resp.text}")

    queue_data = resp.json()
    request_id = queue_data.get("request_id")
    if not request_id:
        raise Exception("fal.ai tidak mengembalikan request_id.")

    status_url = f"https://queue.fal.run/{endpoint}/requests/{request_id}/status"
    result_url = f"https://queue.fal.run/{endpoint}/requests/{request_id}"

    # Poll until done (max 5 minutes)
    for _ in range(150):
        await asyncio.sleep(2)
        async with httpx.AsyncClient(timeout=30.0) as client:
            poll = await client.get(status_url, headers=headers)

        status_data = poll.json()
        status = status_data.get("status")

        if status == "COMPLETED":
            async with httpx.AsyncClient(timeout=30.0) as client:
                result_resp = await client.get(result_url, headers=headers)
            result = result_resp.json()
            video_url = result.get("video", {}).get("url")
            if video_url:
                return video_url
            raise Exception("fal.ai tidak mengembalikan URL video.")

        if status in ("FAILED", "CANCELLED"):
            raise Exception(f"fal.ai Kling gagal: {status_data.get('error', 'Unknown')}")

    raise Exception("fal.ai Kling timeout (>5 menit).")
