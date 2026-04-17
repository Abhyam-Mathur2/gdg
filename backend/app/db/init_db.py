from .database import engine
from ..models.database import Base

def init_db():
    Base.metadata.create_all(bind=engine)
    print("Database initialized")

if __name__ == "__main__":
    init_db()
