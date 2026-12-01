from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List
import models
from database import get_db

router = APIRouter(prefix="/api/habits", tags=["habits"])

class HabitSchema(BaseModel):
    text: str
    done: bool = False

class HabitResponse(HabitSchema):
    id: int
    class Config:
        from_attributes = True

@router.get("/{user_id}", response_model=List[HabitResponse])
def get_habits(user_id: int, db: Session = Depends(get_db)):
    return db.query(models.Habit).filter(models.Habit.user_id == user_id).all()

@router.post("/{user_id}", response_model=HabitResponse)
def create_habit(user_id: int, habit: HabitSchema, db: Session = Depends(get_db)):
    db_habit = models.Habit(**habit.dict(), user_id=user_id)
    db.add(db_habit)
    db.commit()
    db.refresh(db_habit)
    return db_habit

@router.put("/{user_id}/{habit_id}", response_model=HabitResponse)
def update_habit(user_id: int, habit_id: int, habit: HabitSchema, db: Session = Depends(get_db)):
    db_habit = db.query(models.Habit).filter(models.Habit.id == habit_id, models.Habit.user_id == user_id).first()
    if not db_habit:
        raise HTTPException(status_code=404, detail="Habit not found")
    db_habit.text = habit.text
    db_habit.done = habit.done
    db.commit()
    db.refresh(db_habit)
    return db_habit

@router.delete("/{user_id}/{habit_id}")
def delete_habit(user_id: int, habit_id: int, db: Session = Depends(get_db)):
    db_habit = db.query(models.Habit).filter(models.Habit.id == habit_id, models.Habit.user_id == user_id).first()
    if not db_habit:
        raise HTTPException(status_code=404, detail="Habit not found")
    db.delete(db_habit)
    db.commit()
    return {"message": "Habit deleted"}
