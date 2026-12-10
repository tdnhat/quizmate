import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getUserInitials } from "@/lib/utils";
import { User } from "@/types/user";
import { Link } from "react-router-dom";

interface QuizOwnerInfoProps {
    owner: User;
}

const QuizOwnerInfo = ({ owner }: QuizOwnerInfoProps) => {
    return (
        <div>
            <h3 className="text-sm font-medium text-gray-500 mb-2">
                Created by
            </h3>
            <div className="flex items-center">
                <Avatar className="h-10 w-10 mr-3">
                    {owner.avatarUrl ? (
                        <AvatarImage
                            src={owner.avatarUrl}
                            alt={owner.userName}
                            onError={(e) => {
                                (e.target as HTMLImageElement).style.display =
                                    "none";
                            }}
                        />
                    ) : null}
                    <AvatarFallback>{getUserInitials(owner)}</AvatarFallback>
                </Avatar>
                <div>
                    <p className="font-medium">
                        {owner.displayName
                            ? owner.displayName
                            : owner.userName}
                    </p>
                    <Link
                        to={`/authors/${owner.userName}`}
                        className="text-sm text-blue-600 hover:underline"
                    >
                        View profile
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default QuizOwnerInfo;
