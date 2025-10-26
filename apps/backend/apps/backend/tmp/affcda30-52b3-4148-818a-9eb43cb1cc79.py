from manim import *

class BlueSquareMoving(Scene):
    def construct(self):
        self.play(
            MoveToTarget(
                Square(color=BLUE).shift(LEFT),
                run_time=2
            )
        )