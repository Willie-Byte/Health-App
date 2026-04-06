from app.db.session import Base, engine
import app.db.base


def init_db():
    Base.metadata.create_all(bind=engine)


if __name__ == "__main__":
    init_db()