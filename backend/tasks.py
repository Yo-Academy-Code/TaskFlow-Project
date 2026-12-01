from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List
import models
from database import get_db

router = APIRouter(prefix="/api/tasks", tags=["tasks"])

class TaskSchema(BaseModel):
    text: str
    date: str
    done: bool = False

class TaskResponse(TaskSchema):
    id: int
    class Config:
        from_attributes = True

@router.get("/{user_id}", response_model=List[TaskResponse])
def get_tasks(user_id: int, db: Session = Depends(get_db)):
    return db.query(models.Task).filter(models.Task.user_id == user_id).all()

@router.post("/{user_id}", response_model=TaskResponse)
def create_task(user_id: int, task: TaskSchema, db: Session = Depends(get_db)):
    db_task = models.Task(**task.dict(), user_id=user_id)
    db.add(db_task)
    db.commit()
    db.refresh(db_task)
    return db_task

@router.put("/{user_id}/{task_id}", response_model=TaskResponse)
def update_task(user_id: int, task_id: int, task: TaskSchema, db: Session = Depends(get_db)):
    db_task = db.query(models.Task).filter(models.Task.id == task_id, models.Task.user_id == user_id).first()
    if not db_task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    db_task.text = task.text
    db_task.date = task.date
    db_task.done = task.done
    db.commit()
    db.refresh(db_task)
    return db_task

@router.delete("/{user_id}/{task_id}")
def delete_task(user_id: int, task_id: int, db: Session = Depends(get_db)):
    db_task = db.query(models.Task).filter(models.Task.id == task_id, models.Task.user_id == user_id).first()
    if not db_task:
        raise HTTPException(status_code=404, detail="Task not found")
    db.delete(db_task)
    db.commit()
    return {"message": "Task deleted"}
