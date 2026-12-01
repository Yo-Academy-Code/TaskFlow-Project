from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine, Base
import models
import auth, tasks, habits

# Создаем таблицы в базе данных при запуске сервера
models.Base.metadata.create_all(bind=engine)

# Создаем приложение FastAPI
app = FastAPI(title="TaskFlow API")

# Настройка CORS (чтобы фронтенд мог делать запросы к бэкенду)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Для разработки разрешаем всё
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Подключаем наши роутеры (эндпоинты)
app.include_router(auth.router)
app.include_router(tasks.router)
app.include_router(habits.router)

# Корневой эндпоинт для проверки, что сервер работает
@app.get("/")
def read_root():
    return {"message": "TaskFlow Backend is running!"}
